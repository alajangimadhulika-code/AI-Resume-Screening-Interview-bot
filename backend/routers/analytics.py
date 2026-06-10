import json
import logging
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import get_db
from backend import models, schemas
from backend.services import auth_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/analytics", tags=["Dashboard Analytics"])

@router.get("/candidate", response_model=schemas.CandidateAnalytics)
def get_candidate_analytics(
    current_user: models.User = Depends(auth_service.check_role(["candidate"])),
    db: Session = Depends(get_db)
):
    # Resume match data
    resume = db.query(models.Resume).filter(models.Resume.user_id == current_user.id).first()
    resume_score = 0.0
    skill_gap = {"strengths": [], "weaknesses": [], "recommendations": []}
    
    # Get highest score from matches
    best_match = db.query(models.CandidateScore).filter(
        models.CandidateScore.candidate_id == current_user.id
    ).order_by(models.CandidateScore.score.desc()).first()
    
    if best_match:
        resume_score = best_match.score
        skill_gap = {
            "strengths": json.loads(best_match.matched_skills) if best_match.matched_skills else [],
            "weaknesses": json.loads(best_match.missing_skills) if best_match.missing_skills else [],
            "recommendations": [{"topic": item, "type": "technology", "details": f"Focus on mastering {item} to enhance compatibility."} for item in (json.loads(best_match.missing_skills) if best_match.missing_skills else [])]
        }
    elif resume:
        resume_score = 75.0  # Default initial profile evaluation score
        parsed_data = json.loads(resume.parsed_content) if resume.parsed_content else {}
        skill_gap = {
            "strengths": parsed_data.get("skills", []),
            "weaknesses": ["Docker", "AWS"],  # Mock gaps if not matched yet
            "recommendations": [{"topic": "Docker", "type": "technology", "details": "Learn containerization basics."}]
        }
        
    jobs_count = db.query(models.JobDescription).count()
    
    # Interview history
    interviews = db.query(models.Interview).filter(
        models.Interview.candidate_id == current_user.id,
        models.Interview.completed == True
    ).all()
    
    int_attended = len(interviews)
    int_avg = sum([i.overall_score for i in interviews]) / int_attended if int_attended > 0 else 0.0
    
    recent_int = []
    for i in interviews[:5]:
        feedback_report = json.loads(i.feedback) if i.feedback else {}
        job = db.query(models.JobDescription).filter(models.JobDescription.id == i.job_id).first()
        recent_int.append({
            "id": i.id,
            "job_title": job.title if job else "Software Position",
            "score": i.overall_score,
            "date": i.created_at.strftime("%Y-%m-%d"),
            "recommendation": feedback_report.get("hiring_recommendation", "N/A")
        })
        
    return {
        "resume_score": resume_score,
        "matched_jobs_count": jobs_count,
        "interviews_attended": int_attended,
        "avg_interview_score": round(int_avg, 1),
        "recent_interviews": recent_int,
        "skill_gap": skill_gap
    }

@router.get("/recruiter", response_model=schemas.RecruiterAnalytics)
def get_recruiter_analytics(
    current_user: models.User = Depends(auth_service.check_role(["recruiter", "admin"])),
    db: Session = Depends(get_db)
):
    total_candidates = db.query(models.User).filter(models.User.role == "candidate").count()
    
    # Recruiter specific job metrics
    jobs = db.query(models.JobDescription)
    if current_user.role == "recruiter":
        jobs = jobs.filter(models.JobDescription.recruiter_id == current_user.id)
    jobs = jobs.all()
    total_jobs = len(jobs)
    job_ids = [j.id for j in jobs]
    
    # Completed interviews for their postings
    interviews = db.query(models.Interview).filter(
        models.Interview.job_id.in_(job_ids),
        models.Interview.completed == True
    ).all()
    total_interviews = len(interviews)
    
    # Hiring funnel distribution (Excellent Fit, Strong Fit, etc.)
    scores = db.query(models.CandidateScore).filter(models.CandidateScore.job_id.in_(job_ids)).all()
    funnel = {"Excellent Fit": 0, "Strong Fit": 0, "Average Fit": 0, "Weak Fit": 0}
    for s in scores:
        funnel[s.overall_fit] = funnel.get(s.overall_fit, 0) + 1
        
    # Top candidates ranking list
    top_candidates = []
    for s in sorted(scores, key=lambda x: x.score, reverse=True)[:5]:
        candidate = db.query(models.User).filter(models.User.id == s.candidate_id).first()
        job = db.query(models.JobDescription).filter(models.JobDescription.id == s.job_id).first()
        if candidate and job:
            top_candidates.append({
                "candidate_name": candidate.name,
                "job_title": job.title,
                "score": s.score,
                "fit": s.overall_fit
            })
            
    # Skill distribution (gaps and assets)
    skill_dist = {}
    for s in scores:
        matched = json.loads(s.matched_skills) if s.matched_skills else []
        for skill in matched:
            skill_dist[skill] = skill_dist.get(skill, 0) + 1
            
    # If empty, seed some default skills distribution for dashboard charts
    if not skill_dist:
        skill_dist = {"Python": 5, "React": 4, "FastAPI": 3, "Docker": 2, "SQL": 4}
        
    return {
        "total_candidates": total_candidates,
        "total_jobs": total_jobs,
        "total_interviews": total_interviews,
        "hiring_funnel": funnel,
        "skill_distribution": skill_dist,
        "top_candidates": top_candidates
    }

@router.get("/admin", response_model=schemas.AdminAnalytics)
def get_admin_analytics(
    current_user: models.User = Depends(auth_service.check_role(["admin"])),
    db: Session = Depends(get_db)
):
    active_users = db.query(models.User).count()
    recruiters = db.query(models.User).filter(models.User.role == "recruiter").count()
    candidates = db.query(models.User).filter(models.User.role == "candidate").count()
    resumes = db.query(models.Resume).count()
    
    # Audit log counts & cost estimates
    logs = db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).all()
    api_calls_count = 0
    estimated_cost = 0.0
    
    # Simple pricing calculator for mock API cost auditing
    # Resume parse: $0.02, Job Description extract: $0.015, Interview evaluate: $0.008, Question generation: $0.01
    for log in logs:
        action = log.action
        if action in ["RESUME_UPLOADED", "JOB_MATCHED", "INTERVIEW_STARTED", "INTERVIEW_COMPLETED"]:
            api_calls_count += 1
            if action == "RESUME_UPLOADED":
                estimated_cost += 0.02
            elif action == "JOB_MATCHED":
                estimated_cost += 0.01
            elif action == "INTERVIEW_STARTED":
                estimated_cost += 0.015
            elif action == "INTERVIEW_COMPLETED":
                estimated_cost += 0.03
                
    # Format audit logs for response
    recent_logs = []
    for log in logs[:10]:
        user = db.query(models.User).filter(models.User.id == log.user_id).first() if log.user_id else None
        details_val = {}
        if log.details:
            try:
                details_val = json.loads(log.details)
            except Exception:
                details_val = {"message": log.details}
                
        recent_logs.append({
            "id": log.id,
            "user_name": user.name if user else "System/Anonymous",
            "action": log.action,
            "timestamp": log.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
            "details": details_val
        })
        
    return {
        "active_users": active_users,
        "total_recruiters": recruiters,
        "total_candidates": candidates,
        "uploaded_resumes": resumes,
        "api_usage_count": api_calls_count,
        "estimated_ai_cost": round(estimated_cost, 4),
        "recent_audit_logs": recent_logs
    }

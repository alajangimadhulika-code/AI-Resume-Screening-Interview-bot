import json
import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.database import get_db
from backend import models, schemas
from backend.services import auth_service, audit_service, gemini_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/matching", tags=["Matching Engine"])

@router.post("/match/{job_id}", response_model=schemas.CandidateScoreResponse)
def match_candidate_to_job(
    job_id: int,
    current_user: models.User = Depends(auth_service.check_role(["candidate"])),
    db: Session = Depends(get_db)
):
    # Fetch candidate's resume
    resume = db.query(models.Resume).filter(models.Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must upload your resume before matching with a job."
        )
        
    # Fetch job description
    job = db.query(models.JobDescription).filter(models.JobDescription.id == job_id).first()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job opening not found."
        )
        
    # Check if match score already exists
    existing_score = db.query(models.CandidateScore).filter(
        models.CandidateScore.candidate_id == current_user.id,
        models.CandidateScore.job_id == job_id
    ).first()
    
    if existing_score:
        # Return existing
        existing_score.matched_skills = json.loads(existing_score.matched_skills) if existing_score.matched_skills else []
        existing_score.missing_skills = json.loads(existing_score.missing_skills) if existing_score.missing_skills else []
        return existing_score
        
    # Execute AI match
    try:
        resume_data = json.loads(resume.parsed_content) if resume.parsed_content else {}
        jd_data = json.loads(job.extracted_skills) if job.extracted_skills else {}
        
        match_result = gemini_service.match_candidate(resume_data, jd_data)
        gap_result = gemini_service.analyze_skill_gap(resume_data, jd_data)
    except Exception as e:
        logger.error(f"Failed to match candidate: {e}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to run AI matching analysis."
        )
        
    # Save score
    new_score = models.CandidateScore(
        candidate_id=current_user.id,
        job_id=job_id,
        score=match_result.get("score", 70.0),
        matched_skills=json.dumps(match_result.get("matched_skills", [])),
        missing_skills=json.dumps(match_result.get("missing_skills", [])),
        experience_match=match_result.get("experience_match", ""),
        education_match=match_result.get("education_match", ""),
        recommendation=match_result.get("recommendation", ""),
        overall_fit=match_result.get("overall_fit", "Average Fit")
    )
    
    db.add(new_score)
    try:
        db.commit()
        db.refresh(new_score)
        
        # Log action
        audit_service.log_action(
            db=db,
            user_id=current_user.id,
            action="JOB_MATCHED",
            details={"job_id": job_id, "score": new_score.score}
        )
        
        new_score.matched_skills = match_result.get("matched_skills", [])
        new_score.missing_skills = match_result.get("missing_skills", [])
        return new_score
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error saving candidate match: {str(e)}"
        )

@router.get("/rankings/{job_id}", response_model=List[schemas.CandidateRankResponse])
def get_job_rankings(
    job_id: int,
    current_user: models.User = Depends(auth_service.check_role(["recruiter", "admin"])),
    db: Session = Depends(get_db)
):
    # Fetch job opening
    job = db.query(models.JobDescription).filter(models.JobDescription.id == job_id).first()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job opening not found."
        )
        
    # Get all candidates who have uploaded resumes
    resumes = db.query(models.Resume).all()
    rankings = []
    
    for resume in resumes:
        candidate = db.query(models.User).filter(models.User.id == resume.user_id).first()
        if not candidate:
            continue
            
        # Get score if exists
        score_record = db.query(models.CandidateScore).filter(
            models.CandidateScore.candidate_id == candidate.id,
            models.CandidateScore.job_id == job_id
        ).first()
        
        if not score_record:
            # Auto-compute matching on the fly for complete table!
            try:
                resume_data = json.loads(resume.parsed_content) if resume.parsed_content else {}
                jd_data = json.loads(job.extracted_skills) if job.extracted_skills else {}
                match_result = gemini_service.match_candidate(resume_data, jd_data)
                
                score_record = models.CandidateScore(
                    candidate_id=candidate.id,
                    job_id=job_id,
                    score=match_result.get("score", 65.0),
                    matched_skills=json.dumps(match_result.get("matched_skills", [])),
                    missing_skills=json.dumps(match_result.get("missing_skills", [])),
                    experience_match=match_result.get("experience_match", ""),
                    education_match=match_result.get("education_match", ""),
                    recommendation=match_result.get("recommendation", ""),
                    overall_fit=match_result.get("overall_fit", "Average Fit")
                )
                db.add(score_record)
                db.commit()
                db.refresh(score_record)
            except Exception as e:
                logger.error(f"Auto-match failed for candidate {candidate.id}: {e}")
                continue
                
        matched_skills = json.loads(score_record.matched_skills) if score_record.matched_skills else []
        missing_skills = json.loads(score_record.missing_skills) if score_record.missing_skills else []
        
        rankings.append({
            "candidate_id": candidate.id,
            "candidate_name": candidate.name,
            "candidate_email": candidate.email,
            "score": score_record.score,
            "overall_fit": score_record.overall_fit,
            "matched_skills_count": len(matched_skills),
            "missing_skills_count": len(missing_skills)
        })
        
    # Sort rankings by score descending
    rankings.sort(key=lambda x: x["score"], reverse=True)
    return rankings

@router.get("/score/{job_id}", response_model=schemas.CandidateScoreResponse)
def get_candidate_score(
    job_id: int,
    candidate_id: int,
    current_user: models.User = Depends(auth_service.check_role(["recruiter", "admin", "candidate"])),
    db: Session = Depends(get_db)
):
    # Enforce candidate can only fetch their own score
    if current_user.role == "candidate" and current_user.id != candidate_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view this applicant's score."
        )
        
    score_record = db.query(models.CandidateScore).filter(
        models.CandidateScore.candidate_id == candidate_id,
        models.CandidateScore.job_id == job_id
    ).first()
    
    if not score_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No score details exist for this candidate and job."
        )
        
    score_record.matched_skills = json.loads(score_record.matched_skills) if score_record.matched_skills else []
    score_record.missing_skills = json.loads(score_record.missing_skills) if score_record.missing_skills else []
    return score_record

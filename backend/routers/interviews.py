import json
import logging
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.database import get_db
from backend import models, schemas
from backend.services import auth_service, audit_service, gemini_service, pdf_service
from backend.services.rag_service import rag_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/interviews", tags=["Mock Interview Agent"])

@router.post("/start", response_model=schemas.InterviewResponse)
def start_interview(
    setup: schemas.InterviewStart,
    current_user: models.User = Depends(auth_service.check_role(["candidate"])),
    db: Session = Depends(get_db)
):
    # Retrieve candidate resume
    resume = db.query(models.Resume).filter(models.Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload your resume before starting a mock interview."
        )
        
    # Retrieve job description
    job = db.query(models.JobDescription).filter(models.JobDescription.id == setup.job_id).first()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job description not found."
        )
        
    # Query matching base questions from ChromaDB RAG
    try:
        resume_data = json.loads(resume.parsed_content) if resume.parsed_content else {}
        jd_data = json.loads(job.extracted_skills) if job.extracted_skills else {}
        
        # Pull up to 8 relevant questions from the RAG store
        rag_questions = rag_service.search_questions(
            query=f"{job.title} {', '.join(resume_data.get('skills', []))}",
            count=8
        )
        rag_texts = [q["text"] for q in rag_questions]
        
        # Generate custom questions combining candidate resume, job opening, and RAG suggestions
        ai_questions = gemini_service.generate_interview_questions(
            resume_data=resume_data,
            jd_data=jd_data,
            base_questions=rag_texts,
            count=setup.question_count,
            difficulty=setup.difficulty
        )
    except Exception as e:
        logger.error(f"Failed to generate interview questions: {e}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to generate AI interview questions."
        )
        
    # Standardize questions structure
    session_questions = []
    for idx, q in enumerate(ai_questions):
        # Attach citation from matching RAG questions if text overlaps or is similar
        citation = "AI Generated"
        for rq in rag_questions:
            # simple check for citation mapping
            if rq.get("citation") and (rq["text"][:20].lower() in q.get("text", "").lower()):
                citation = rq["citation"]
                break
                
        session_questions.append({
            "id": idx,
            "text": q.get("text", "Question text failed to generate."),
            "type": q.get("type", "Technical"),
            "difficulty": q.get("difficulty", setup.difficulty),
            "citation": citation,
            "answer": "",
            "evaluation": None
        })
        
    # Save interview session
    new_interview = models.Interview(
        candidate_id=current_user.id,
        job_id=setup.job_id,
        questions=json.dumps(session_questions),
        completed=False
    )
    
    db.add(new_interview)
    try:
        db.commit()
        db.refresh(new_interview)
        
        # Log action
        audit_service.log_action(
            db=db,
            user_id=current_user.id,
            action="INTERVIEW_STARTED",
            details={"job_id": setup.job_id, "interview_id": new_interview.id}
        )
        
        # Prepare first question
        first_q = session_questions[0]
        return {
            "interview_id": new_interview.id,
            "job_id": new_interview.job_id,
            "current_question_index": 0,
            "total_questions": len(session_questions),
            "completed": False,
            "question": {
                "id": first_q["id"],
                "text": first_q["text"],
                "type": first_q["type"],
                "difficulty": first_q["difficulty"]
            },
            "questions": session_questions
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error starting interview session: {str(e)}"
        )

@router.post("/submit", response_model=schemas.InterviewResponse)
def submit_answer(
    submission: schemas.AnswerSubmit,
    current_user: models.User = Depends(auth_service.check_role(["candidate"])),
    db: Session = Depends(get_db)
):
    interview = db.query(models.Interview).filter(
        models.Interview.id == submission.interview_id,
        models.Interview.candidate_id == current_user.id
    ).first()
    
    if not interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview session not found."
        )
        
    if interview.completed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This interview session has already been completed."
        )
        
    questions_list = json.loads(interview.questions)
    
    # Identify which question index we are answering (the first one that has no answer yet)
    current_idx = -1
    for i, q in enumerate(questions_list):
        if not q.get("answer"):
            current_idx = i
            break
            
    if current_idx == -1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="All questions in this interview have already been answered."
        )
        
    current_q = questions_list[current_idx]
    
    # Retrieve job description info and resume info for evaluation context
    job = db.query(models.JobDescription).filter(models.JobDescription.id == interview.job_id).first()
    resume = db.query(models.Resume).filter(models.Resume.user_id == current_user.id).first()
    
    job_title = job.title if job else "Software Developer"
    resume_data = json.loads(resume.parsed_content) if resume and resume.parsed_content else {}
    resume_skills = resume_data.get("skills", [])
    
    # Evaluate answer using Gemini
    try:
        evaluation = gemini_service.evaluate_answer(
            question=current_q["text"],
            answer=submission.answer,
            jd_title=job_title,
            resume_skills=resume_skills
        )
    except Exception as e:
        logger.error(f"Failed to evaluate answer: {e}")
        # MOCK fallback to prevent blocking
        evaluation = gemini_service.get_mock_answer_evaluation(current_q["text"], submission.answer)
        
    # Save answer and evaluation
    current_q["answer"] = submission.answer
    current_q["evaluation"] = evaluation
    questions_list[current_idx] = current_q
    
    # Determine if this was the final question
    next_idx = current_idx + 1
    completed = next_idx >= len(questions_list)
    
    # Update interview record
    interview.questions = json.dumps(questions_list)
    
    if completed:
        interview.completed = True
        # Calculate overall score (average of individual question scores)
        scores = [q["evaluation"]["score"] for q in questions_list if q.get("evaluation")]
        avg_score = sum(scores) / len(scores) if scores else 70.0
        interview.overall_score = round(avg_score, 1)
        
        # Get Job Match score if it exists, else auto-run matching
        match_score_record = db.query(models.CandidateScore).filter(
            models.CandidateScore.candidate_id == current_user.id,
            models.CandidateScore.job_id == interview.job_id
        ).first()
        
        if match_score_record:
            match_data = {
                "score": match_score_record.score,
                "matched_skills": json.loads(match_score_record.matched_skills) if match_score_record.matched_skills else [],
                "missing_skills": json.loads(match_score_record.missing_skills) if match_score_record.missing_skills else []
            }
        else:
            # Fallback mock/simple match structure
            match_data = {"score": 80.0, "matched_skills": resume_skills, "missing_skills": []}
            
        # Generate overall feedback report using Gemini
        try:
            overall_report = gemini_service.generate_overall_feedback(questions_list, match_data)
        except Exception as e:
            logger.error(f"Failed to generate feedback report: {e}")
            overall_report = gemini_service.get_mock_final_report(match_data, questions_list)
            
        interview.feedback = json.dumps(overall_report)
        
        # Generate PDF report file
        pdf_filename = f"report_session_{interview.id}.pdf"
        try:
            pdf_path = pdf_service.generate_pdf_report(
                candidate_name=current_user.name,
                job_title=job_title,
                report_data=overall_report,
                qa_list=questions_list,
                output_filename=pdf_filename
            )
            
            # Save Report record in db
            new_report = models.Report(
                candidate_id=current_user.id,
                job_id=interview.job_id,
                interview_id=interview.id,
                report_url=f"/api/v1/reports/download/report_session_{interview.id}.pdf"
            )
            db.add(new_report)
            
        except Exception as e:
            logger.error(f"Error during PDF generation/report saving: {e}")
            
        # Log action
        audit_service.log_action(
            db=db,
            user_id=current_user.id,
            action="INTERVIEW_COMPLETED",
            details={"interview_id": interview.id, "score": interview.overall_score}
        )
        
    try:
        db.commit()
        db.refresh(interview)
        
        if completed:
            feedback_report = json.loads(interview.feedback)
            return {
                "interview_id": interview.id,
                "job_id": interview.job_id,
                "current_question_index": next_idx,
                "total_questions": len(questions_list),
                "completed": True,
                "overall_score": interview.overall_score,
                "feedback": feedback_report,
                "questions": questions_list
            }
        else:
            next_q = questions_list[next_idx]
            return {
                "interview_id": interview.id,
                "job_id": interview.job_id,
                "current_question_index": next_idx,
                "total_questions": len(questions_list),
                "completed": False,
                "question": {
                    "id": next_q["id"],
                    "text": next_q["text"],
                    "type": next_q["type"],
                    "difficulty": next_q["difficulty"]
                },
                "questions": questions_list
            }
            
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error saving response submission: {str(e)}"
        )

@router.get("/history", response_model=List[schemas.InterviewResponse])
def get_interview_history(
    current_user: models.User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db)
):
    # Candidates see their own; Recruiters/Admins see all
    if current_user.role == "candidate":
        sessions = db.query(models.Interview).filter(
            models.Interview.candidate_id == current_user.id,
            models.Interview.completed == True
        ).all()
    else:
        sessions = db.query(models.Interview).filter(
            models.Interview.completed == True
        ).all()
        
    output = []
    for s in sessions:
        feedback_val = json.loads(s.feedback) if s.feedback else {}
        output.append({
            "interview_id": s.id,
            "job_id": s.job_id,
            "current_question_index": len(json.loads(s.questions)) if s.questions else 0,
            "total_questions": len(json.loads(s.questions)) if s.questions else 0,
            "completed": s.completed,
            "overall_score": s.overall_score,
            "feedback": feedback_val
        })
    return output

@router.get("/{interview_id}", response_model=schemas.InterviewResponse)
def get_interview_by_id(
    interview_id: int,
    current_user: models.User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db)
):
    interview = db.query(models.Interview).filter(models.Interview.id == interview_id).first()
    if not interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview session not found."
        )
        
    if current_user.role == "candidate" and interview.candidate_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view this interview."
        )
        
    questions_list = json.loads(interview.questions) if interview.questions else []
    feedback_report = json.loads(interview.feedback) if interview.feedback else {}
    
    # Determine current index
    current_idx = 0
    for i, q in enumerate(questions_list):
        if not q.get("answer"):
            current_idx = i
            break
    if interview.completed:
        current_idx = len(questions_list)
        
    response_data = {
        "interview_id": interview.id,
        "job_id": interview.job_id,
        "current_question_index": current_idx,
        "total_questions": len(questions_list),
        "completed": interview.completed,
        "overall_score": interview.overall_score,
        "feedback": feedback_report if interview.completed else None,
        "questions": questions_list
    }
    
    if not interview.completed and current_idx < len(questions_list):
        current_q = questions_list[current_idx]
        response_data["question"] = {
            "id": current_q["id"],
            "text": current_q["text"],
            "type": current_q["type"],
            "difficulty": current_q["difficulty"]
        }
        
    return response_data

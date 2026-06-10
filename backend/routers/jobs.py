import json
import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.database import get_db
from backend import models, schemas
from backend.services import auth_service, audit_service, gemini_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/jobs", tags=["Job Descriptions"])

@router.post("", response_model=schemas.JobDescriptionResponse, status_code=status.HTTP_201_CREATED)
def create_job(
    job_data: schemas.JobDescriptionCreate,
    current_user: models.User = Depends(auth_service.check_role(["recruiter", "admin"])),
    db: Session = Depends(get_db)
):
    try:
        # Extract structured details from Job Description content using Gemini
        extracted_data = gemini_service.extract_job_description(job_data.content)
    except Exception as e:
        logger.error(f"Gemini JD extraction failure: {e}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to parse job description structure with Gemini AI."
        )
        
    new_job = models.JobDescription(
        recruiter_id=current_user.id,
        title=job_data.title,
        content=job_data.content,
        extracted_skills=json.dumps(extracted_data)
    )
    
    db.add(new_job)
    try:
        db.commit()
        db.refresh(new_job)
        
        # Log action
        audit_service.log_action(
            db=db,
            user_id=current_user.id,
            action="JOB_DESCRIPTION_UPLOADED",
            details={"title": new_job.title, "job_id": new_job.id}
        )
        
        # Format response
        new_job.extracted_skills = extracted_data
        return new_job
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error saving job opening: {str(e)}"
        )

@router.get("", response_model=List[schemas.JobDescriptionResponse])
def get_all_jobs(
    current_user: models.User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db)
):
    # Recruiters/admins see their own or all, candidates see all available postings
    if current_user.role == "recruiter":
        jobs = db.query(models.JobDescription).filter(models.JobDescription.recruiter_id == current_user.id).all()
    else:
        jobs = db.query(models.JobDescription).all()
        
    # Parse JSON text back to schemas structure
    for job in jobs:
        job.extracted_skills = json.loads(job.extracted_skills) if job.extracted_skills else {}
        
    return jobs

@router.get("/{job_id}", response_model=schemas.JobDescriptionResponse)
def get_job_by_id(
    job_id: int,
    current_user: models.User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db)
):
    job = db.query(models.JobDescription).filter(models.JobDescription.id == job_id).first()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job opening not found."
        )
        
    job.extracted_skills = json.loads(job.extracted_skills) if job.extracted_skills else {}
    return job

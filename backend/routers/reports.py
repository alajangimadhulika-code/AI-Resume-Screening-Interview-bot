import os
import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from backend.database import get_db
from backend import models, schemas
from backend.services import auth_service, audit_service
from backend.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/reports", tags=["Feedback Reports"])

@router.get("", response_model=List[schemas.ReportResponse])
def get_all_reports(
    current_user: models.User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role == "candidate":
        reports = db.query(models.Report).filter(models.Report.candidate_id == current_user.id).all()
    elif current_user.role == "recruiter":
        # Recruiter sees reports for job openings they posted
        jobs = db.query(models.JobDescription).filter(models.JobDescription.recruiter_id == current_user.id).all()
        job_ids = [job.id for job in jobs]
        reports = db.query(models.Report).filter(models.Report.job_id.in_(job_ids)).all()
    else:  # Admin
        reports = db.query(models.Report).all()
        
    return reports

@router.get("/download/{filename}")
def download_pdf_report(
    filename: str,
    current_user: models.User = Depends(auth_service.get_current_user),
    db: Session = Depends(get_db)
):
    # Security: Sanitise path
    safe_filename = os.path.basename(filename)
    file_path = os.path.join(settings.UPLOAD_DIR, "reports", safe_filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="PDF report file does not exist on disk."
        )
        
    # Log report download activity
    audit_service.log_action(
        db=db,
        user_id=current_user.id,
        action="REPORT_DOWNLOADED",
        details={"filename": safe_filename}
    )
    
    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=f"Candidate_Feedback_{safe_filename}"
    )

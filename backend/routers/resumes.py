import os
import uuid
import json
import logging
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from backend.database import get_db
from backend import models, schemas
from backend.services import auth_service, audit_service, gemini_service
from backend.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/resumes", tags=["Resumes"])

def extract_text_from_pdf(file_path: str) -> str:
    try:
        from pypdf import PdfReader
        reader = PdfReader(file_path)
        text = ""
        for page in reader.pages:
            text += page.extract_text() or ""
        return text
    except Exception as e:
        logger.error(f"Failed to parse PDF file: {e}")
        raise ValueError("Could not read text content from PDF resume.")

def extract_text_from_docx(file_path: str) -> str:
    try:
        import docx
        doc = docx.Document(file_path)
        text = "\n".join([p.text for p in doc.paragraphs])
        return text
    except Exception as e:
        logger.error(f"Failed to parse DOCX file: {e}")
        raise ValueError("Could not read text content from DOCX resume.")

@router.post("/upload", response_model=schemas.ResumeResponse)
def upload_resume(
    file: UploadFile = File(...),
    current_user: models.User = Depends(auth_service.check_role(["candidate", "admin"])),
    db: Session = Depends(get_db)
):
    # Validate extension
    filename = file.filename
    ext = os.path.splitext(filename)[1].lower()
    
    if ext not in [".pdf", ".docx"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Only PDF and DOCX resumes are supported."
        )
        
    # Save file securely with random UUID
    unique_filename = f"{uuid.uuid4()}{ext}"
    resumes_dir = os.path.join(settings.UPLOAD_DIR, "resumes")
    os.makedirs(resumes_dir, exist_ok=True)
    file_path = os.path.join(resumes_dir, unique_filename)
    
    try:
        with open(file_path, "wb") as buffer:
            buffer.write(file.file.read())
    except Exception as e:
        logger.error(f"File writing failure: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save uploaded file."
        )
        
    # Extract text content
    try:
        if ext == ".pdf":
            extracted_text = extract_text_from_pdf(file_path)
        else:
            extracted_text = extract_text_from_docx(file_path)
            
        if not extracted_text.strip():
            raise ValueError("Extracted text is empty.")
    except Exception as e:
        # Clean up file
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Could not extract text from document: {str(e)}"
        )
        
    # Parse resume details using Gemini
    try:
        parsed_data = gemini_service.parse_resume(extracted_text)
    except Exception as e:
        logger.error(f"Gemini resume parsing error: {e}")
        # Clean up file
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to analyze resume structure with Gemini."
        )
        
    # Save to database
    parsed_json_str = json.dumps(parsed_data)
    
    # Check if candidate already has a resume uploaded; if so, update it, or add new
    existing_resume = db.query(models.Resume).filter(models.Resume.user_id == current_user.id).first()
    if existing_resume:
        # Delete old file
        old_file_path = existing_resume.file_url
        if os.path.exists(old_file_path):
            try:
                os.remove(old_file_path)
            except Exception:
                pass
        
        existing_resume.file_url = file_path
        existing_resume.filename = filename
        existing_resume.parsed_content = parsed_json_str
        existing_resume.upload_date = models.datetime.datetime.utcnow()
        resume_record = existing_resume
    else:
        resume_record = models.Resume(
            user_id=current_user.id,
            file_url=file_path,
            filename=filename,
            parsed_content=parsed_json_str
        )
        db.add(resume_record)
        
    try:
        db.commit()
        db.refresh(resume_record)
        
        # Log action
        audit_service.log_action(
            db=db,
            user_id=current_user.id,
            action="RESUME_UPLOADED",
            details={"filename": filename, "resume_id": resume_record.id}
        )
        
        # Deserialize JSON for output schema
        resume_record.parsed_content = parsed_data
        return resume_record
        
    except Exception as e:
        db.rollback()
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error writing resume: {str(e)}"
        )

@router.get("/me", response_model=schemas.ResumeResponse)
def get_my_resume(
    current_user: models.User = Depends(auth_service.check_role(["candidate", "admin"])),
    db: Session = Depends(get_db)
):
    resume = db.query(models.Resume).filter(models.Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume uploaded yet"
        )
    # Parse back the content
    resume.parsed_content = json.loads(resume.parsed_content) if resume.parsed_content else {}
    return resume

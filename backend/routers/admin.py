import json
import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.database import get_db
from backend import models, schemas
from backend.services import auth_service, audit_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin", tags=["Admin Module"])

@router.get("/users", response_model=List[schemas.UserResponse])
def list_users(
    current_user: models.User = Depends(auth_service.check_role(["admin"])),
    db: Session = Depends(get_db)
):
    users = db.query(models.User).all()
    return users

@router.delete("/users/{user_id}", status_code=status.HTTP_200_OK)
def delete_user(
    user_id: int,
    current_user: models.User = Depends(auth_service.check_role(["admin"])),
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found."
        )
        
    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own administrative account."
        )
        
    db.delete(user)
    try:
        db.commit()
        
        # Log action
        audit_service.log_action(
            db=db,
            user_id=current_user.id,
            action="USER_DELETED",
            details={"deleted_user_id": user_id, "deleted_user_email": user.email}
        )
        
        return {"detail": "User account successfully removed from system."}
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error deleting user: {str(e)}"
        )

@router.get("/audit-logs", response_model=List[schemas.AuditLogResponse])
def get_all_audit_logs(
    current_user: models.User = Depends(auth_service.check_role(["admin"])),
    db: Session = Depends(get_db)
):
    logs = db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).all()
    
    formatted_logs = []
    for log in logs:
        user = db.query(models.User).filter(models.User.id == log.user_id).first() if log.user_id else None
        details_dict = {}
        if log.details:
            try:
                details_dict = json.loads(log.details)
            except Exception:
                details_dict = {"raw_value": log.details}
                
        formatted_logs.append({
            "id": log.id,
            "user_id": log.user_id,
            "user_name": user.name if user else "Anonymous",
            "action": log.action,
            "timestamp": log.timestamp,
            "details": details_dict
        })
        
    return formatted_logs

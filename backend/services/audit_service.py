import json
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from backend.models import AuditLog

def log_action(db: Session, user_id: Optional[int], action: str, details: Optional[Dict[str, Any]] = None) -> AuditLog:
    """
    Log an administrative or user activity inside the system.
    """
    details_str = None
    if details:
        try:
            details_str = json.dumps(details)
        except Exception:
            details_str = str(details)
            
    log_entry = AuditLog(
        user_id=user_id,
        action=action,
        details=details_str
    )
    
    db.add(log_entry)
    try:
        db.commit()
        db.refresh(log_entry)
    except Exception:
        db.rollback()
    
    return log_entry

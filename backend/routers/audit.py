from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel, ConfigDict
from datetime import datetime

from backend.database import get_db
from backend.models import AuditEvent, User
from backend.auth.rbac import RequireRole

router = APIRouter(prefix="/api/v1/audit", tags=["audit"])

class AuditEventResponse(BaseModel):
    id: int
    action: str
    user_id: Optional[int] = None
    username: Optional[str] = None
    user_email: Optional[str] = None
    user_role: Optional[str] = None
    resource_type: Optional[str] = None
    resource_id: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    payload_json: Optional[dict] = None
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)

@router.get("/events", response_model=List[AuditEventResponse])
def get_audit_events(limit: int = 500, db: Session = Depends(get_db), current_user = Depends(RequireRole(["admin"]))):
    """Renvoie la liste complète des événements d'audit enrichie avec le nom et le rôle de l'utilisateur."""
    events = db.query(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(limit).all()
    
    user_ids = {e.user_id for e in events if e.user_id}
    users_map = {}
    if user_ids:
        users = db.query(User).filter(User.id.in_(user_ids)).all()
        users_map = {u.id: u for u in users}

    results = []
    for e in events:
        u = users_map.get(e.user_id) if e.user_id else None
        role_name = u.roles[0].name if (u and u.roles) else None
        results.append({
            "id": e.id,
            "action": e.action,
            "user_id": e.user_id,
            "username": u.username if u else None,
            "user_email": u.email if u else None,
            "user_role": role_name,
            "resource_type": e.resource_type,
            "resource_id": e.resource_id,
            "ip_address": e.ip_address,
            "user_agent": e.user_agent,
            "payload_json": e.payload_json,
            "created_at": e.created_at,
        })
    return results

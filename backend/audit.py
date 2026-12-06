"""Journalisation centralisée des événements d'audit (table audit_event)."""
from sqlalchemy.orm import Session
from backend.models import AuditEvent


def log_audit(
    db: Session,
    action: str,
    user_id: int = None,
    resource_type: str = "system",
    resource_id: str = None,
    ip_address: str = None,
) -> None:
    """Enregistre un événement dans audit_event."""
    audit = AuditEvent(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        ip_address=ip_address,
    )
    db.add(audit)
    db.commit()

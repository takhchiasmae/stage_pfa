from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import User
from backend.auth.auth_handler import decode_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)
from typing import Optional


import os

DEMO_MODE = os.getenv("DEMO_MODE", "false").lower() == "true"

def get_current_user(token: Optional[str] = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    def demo_fallback():
        if DEMO_MODE:
            admin = db.query(User).filter(User.username == "admin").first()
            if admin:
                return admin
        raise credentials_exception

    if not token:
        return demo_fallback()

    try:
        payload = decode_token(token)
    except Exception:
        return demo_fallback()

    username: str = payload.get("sub")
    if username is None:
        return demo_fallback()

    user = db.query(User).filter(User.username == username).first()
    if user is None:
        return demo_fallback()

    return user


def get_current_active_user(current_user: User = Depends(get_current_user)):
    if not current_user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user


class RequireRole:
    def __init__(self, allowed_roles: list[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, user: User = Depends(get_current_active_user)):
        # Admin is implicitly allowed to access any role-protected route
        user_roles = [r.name for r in user.roles]
        if "admin" not in user_roles and not any(r in self.allowed_roles for r in user_roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Operation not permitted"
            )
        return user
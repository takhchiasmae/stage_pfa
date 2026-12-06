import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.database import SessionLocal
from backend import models
from backend.auth.auth_handler import get_password_hash

def create_or_update_user(db, username, email, password, role_name, full_name):
    role = db.query(models.Role).filter_by(name=role_name).first()
    if not role:
        print(f"Role '{role_name}' non trouve. Creation du role...")
        role = models.Role(name=role_name, description=f"Role {role_name}")
        db.add(role)
        db.commit()
        db.refresh(role)

    user = db.query(models.User).filter((models.User.username == username) | (models.User.email == email)).first()
    if not user:
        user = models.User(
            username=username,
            email=email,
            hashed_password=get_password_hash(password),
            full_name=full_name,
            is_active=True,
            roles=[role]
        )
        db.add(user)
        print(f"[OK] Utilisateur '{username}' ({email}) cree avec le role '{role_name}'.")
    else:
        user.username = username
        user.email = email
        user.hashed_password = get_password_hash(password)
        user.full_name = full_name
        user.is_active = True
        user.failed_login_attempts = 0
        user.locked_until = None
        if role not in user.roles:
            user.roles = [role]
        print(f"[UPDATE] Utilisateur '{username}' ({email}) mis a jour avec le role '{role_name}'.")
    
    db.commit()

def main():
    db = SessionLocal()
    try:
        accounts = [
            {
                "username": "admin",
                "email": "admin@equipement.gov.ma",
                "password": "AdminPassword2026!",
                "role": "admin",
                "full_name": "Administrateur Systeme"
            },
            {
                "username": "analyst",
                "email": "analyste@equipement.gov.ma",
                "password": "AnalystPassword2026!",
                "role": "analyst",
                "full_name": "Analyste Metier & IA"
            },
            {
                "username": "lecteur",
                "email": "lecteur@equipement.gov.ma",
                "password": "ReaderPassword2026!",
                "role": "reader",
                "full_name": "Lecteur Consultation"
            }
        ]

        for acc in accounts:
            create_or_update_user(
                db=db,
                username=acc["username"],
                email=acc["email"],
                password=acc["password"],
                role_name=acc["role"],
                full_name=acc["full_name"]
            )
            
        print("\n--- Liste complete des utilisateurs enregistres ---")
        users = db.query(models.User).all()
        for u in users:
            roles_list = [r.name for r in u.roles]
            print(f"ID: {u.id} | Username: {u.username} | Email: {u.email} | Roles: {roles_list} | Actif: {u.is_active}")
            
    finally:
        db.close()

if __name__ == "__main__":
    main()

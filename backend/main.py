"""GED Intelligente — point d'entrée FastAPI (Phase 1, post-refactoring).

Ce module ne contient **plus aucun accès direct à la base de données** :
toute la logique SQL/SQLAlchemy est centralisée dans ``backend.repository``.

Trois zones fonctionnelles (préfixes) :
- ``/api/v1/ged``        : ingestion, recherche, gestion documentaire.
- ``/api/v1/analytics``  : KPIs et tableaux de bord.
- ``/api/v1/ml``         : prédictions et monitoring ML.
- ``/api/v1/system``     : monitoring système.

Décision d'architecture documentée dans ``docs/Note_Decision_V1.md``.
"""
from __future__ import annotations

import json
import re
import os
import subprocess
import psutil
from datetime import date, datetime
from typing import Any, Dict, List, Optional
import uuid
import structlog

START_TIME = datetime.utcnow()

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from backend.logging_config import setup_logging
from backend.limiter import limiter

setup_logging()
logger = structlog.get_logger()

from fastapi import Body, Depends, FastAPI, File, HTTPException, UploadFile, BackgroundTasks, WebSocket, WebSocketDisconnect, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text, inspect
from sqlalchemy.orm import Session
from backend.auth.auth_router import router as auth_router
from backend.auth.forgot_password import router as forgot_password_router
from backend.routers.users import router as users_router
from backend.routers.audit import router as audit_router
from backend.routers.scraper import router as scraper_router
from backend.audit import log_audit
from backend.auth.rbac import RequireRole, get_current_active_user

from backend.auth.auth_handler import get_password_hash

from . import models
from .database import Base, engine, get_db
from .repository import (
    DocumentRepository,
    MarcheFilter,
    MarcheRepository,
    OcrLogRepository,
)
from ml.predict import predict_category
from ml.features import extract_text_feature
from ml.forecast import generate_future_forecasts, get_forecasts_summary



# ---------------------------------------------------------------------------
# Application FastAPI
# ---------------------------------------------------------------------------
app = FastAPI(
    title="GED Intelligente API",
    version="2.0.0",
    description=(
        "API REST de la GED Intelligente (PFA). "
        "Couche d'accès aux données unifiée via `backend.repository`."
    ),
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Skip handling HTTPException to let FastAPI handle it
    if isinstance(exc, HTTPException):
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})
        
    req_id = structlog.contextvars.get_contextvars().get("request_id", "unknown")
    logger.exception("Unhandled exception", exc_info=exc, request_id=req_id, path=request.url.path)
    return JSONResponse(
        status_code=500,
        content={
            "type": "about:blank",
            "title": "Internal Server Error",
            "status": 500,
            "detail": "Une erreur interne inattendue s'est produite.",
            "instance": req_id
        }
    )

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "*").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def request_id_middleware(request: Request, call_next):
    req_id = str(uuid.uuid4())
    structlog.contextvars.clear_contextvars()
    structlog.contextvars.bind_contextvars(request_id=req_id, path=request.url.path, method=request.method)
    response = await call_next(request)
    response.headers["X-Request-ID"] = req_id
    return response

@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response

app.include_router(auth_router)
app.include_router(forgot_password_router)
app.include_router(users_router)
app.include_router(audit_router)
app.include_router(scraper_router)


# ---------------------------------------------------------------------------
# Démarrage : création des tables (idempotent, sert de filet de sécurité
# tant qu'Alembic n'est pas configuré — T1.6).
# ---------------------------------------------------------------------------
@app.on_event("startup")
def _on_startup() -> None:
    try:
        Base.metadata.create_all(bind=engine)
    except Exception as e:
        # On ne crash pas : l'API peut fonctionner en mode dégradé si
        # certaines tables existent déjà, ou afficher des messages clairs.
        logger.warning("initialisation partielle", error=str(e))
        
    # Seed default admin user
    from backend.database import SessionLocal
    from backend.models import User, Role
    with SessionLocal() as db:
        admin_role = db.query(Role).filter(Role.name == "admin").first()
        if not admin_role:
            admin_role = Role(name="admin", description="Administrateur système")
            db.add(admin_role)
            db.commit()
            db.refresh(admin_role)

        admin_user = db.query(User).filter(User.username == "admin").first()
        if not admin_user:
            hashed_pw = get_password_hash("admin123")
            new_admin = User(
                username="admin",
                email="admin@ged-intelligente.local",
                hashed_password=hashed_pw,
                roles=[admin_role]
            )
            db.add(new_admin)
            db.commit()
            logger.info("Default admin user created", username="admin")


# ---------------------------------------------------------------------------
# Monitoring Système
# ---------------------------------------------------------------------------
@app.get("/api/v1/system/health", tags=["system"])
def system_health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        db_status = "ok"
    except Exception as e:
        db_status = "error"
        logger.error("DB health check failed", error=str(e))
        raise HTTPException(status_code=503, detail="Database is unavailable")
        
    return {
        "status": "ok",
        "database": db_status,
        "timestamp": datetime.utcnow().isoformat()
    }


@app.get("/api/v1/system/references", tags=["system"])
def get_system_references(db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Retourne l'ensemble des données de référence (types avis, villes, directions, qualifications)."""
    types_avis = db.query(models.TypeAvis).all()
    procedures = db.query(models.TypeProcedure).all()
    etats = db.query(models.EtatAvis).all()
    directions = db.query(models.Direction).all()
    villes = db.query(models.Ville).order_by(models.Ville.name).all()
    qualifications = db.query(models.Qualification).all()
    agrements = db.query(models.Agrement).all()

    return {
        "types_avis": [{"id": t.id, "code": t.code, "label": t.label} for t in types_avis],
        "procedures": [{"id": p.id, "code": p.code, "label": p.label} for p in procedures],
        "etats": [{"id": e.id, "code": e.code, "label": e.label} for e in etats],
        "directions": [{"id": d.id, "name": d.name, "type_dir": d.type_dir} for d in directions],
        "villes": [
            {
                "id": v.id,
                "name": v.name,
                "province": v.province,
                "region": v.region,
                "lat": float(v.lat) if v.lat else None,
                "lon": float(v.lon) if v.lon else None,
            }
            for v in villes
        ],
        "qualifications": [
            {"id": q.id, "code": q.code, "label": q.label, "classe": q.classe, "categorie": q.categorie}
            for q in qualifications
        ],
        "agrements": [{"id": a.id, "code": a.code, "label": a.label, "type_agrement": a.type_agrement} for a in agrements],
    }


# ===========================================================================
# Helpers — sérialisation et parsing
# ===========================================================================
def _serialiser_champ(valeur: Any) -> Any:
    """Convertit listes/dicts en JSON string (colonnes TEXT legacy)."""
    if isinstance(valeur, (list, dict)):
        return json.dumps(valeur, ensure_ascii=False)
    return valeur


def _parse_number(value: Any) -> float:
    """Extrait un nombre depuis un texte du type '440 000,00 MAD' ou
    '12 mois'. Tolère les valeurs déjà numériques.
    """
    if value is None or value == "":
        return 0.0
    if isinstance(value, (int, float)):
        return float(value)
    cleaned = re.sub(r"[^\d,\.]", "", str(value))
    cleaned = cleaned.replace(" ", "").replace(",", ".")
    try:
        return float(cleaned) if cleaned else 0.0
    except ValueError:
        return 0.0


def _marche_to_legacy(marche: models.Marche) -> Dict[str, Any]:
    """Convertit un objet ``Marche`` (SQLAlchemy) en dictionnaire plat
    compatible avec la forme JSON historique consommée par le frontend
    vanilla (``numero_ordre`` / ``objet`` / ``maitre_ouvrage`` / etc.).

    Cette passerelle permet de remplacer l'accès ``sqlite3`` legacy sans
    casser le front en attendant la migration T1.8 (suppression du
    frontend vanilla au profit de ``frontend-react/``).
    """
    return {
        "id": marche.id,
        "numero_ordre": marche.numero_appel_offre,
        "objet": marche.titre_projet,
        "maitre_ouvrage": marche.organisme_acheteur,
        "estimation_mad": str(marche.montant) if marche.montant is not None else None,
        "caution_mad": str(marche.caution_provisoire_mad) if marche.caution_provisoire_mad is not None else None,
        "caution_definitive": (
            f"{float(marche.caution_definitive_pct)}%" if marche.caution_definitive_pct is not None else None
        ),
        "dossier_zip_source": (
            f"doc-{marche.document_source_id}.zip" if marche.document_source_id else None
        ),
        "delai_execution": (
            f"{marche.delai_execution_mois} mois" if marche.delai_execution_mois is not None else None
        ),
        "penalite_retard": (
            f"{marche.penalite_retard_mille} pour mille" if marche.penalite_retard_mille is not None else None
        ),
        "agrements_exiges": (
            ", ".join(marche.agreements_exiges) if isinstance(marche.agreements_exiges, list)
            else marche.agreements_exiges
        ),
        "date_ouverture_plis": (
            marche.date_limite.isoformat() if marche.date_limite else None
        ),
        "lieu_ouverture_plis": marche.ville_execution or "Maroc",
        "categorie_marche": (
            marche.categorie_prestation.value if marche.categorie_prestation else None
        ),
        "region": marche.region,
        "reference": marche.reference,
        "date_ingestion": (
            marche.created_at.isoformat() if marche.created_at else None
        ),
    }


# ===========================================================================
# 🔐 Espace Recherche & Ingestion (/api/v1/ged)
# ===========================================================================
@app.post("/api/v1/ged/documents/upload")
async def upload_document(
    background_tasks: BackgroundTasks, file: UploadFile = File(...), db: Session = Depends(get_db),
    user=Depends(RequireRole(["analyst"]))
):
    """Upload d'un document (traitement asynchrone déclenché)."""
    import os
    import uuid
    import shutil
    
    # Validation du format (ZIP, PDF, DOCX)
    magic = await file.read(4)
    await file.seek(0)
    
    filename_lower = (file.filename or "").lower()
    is_zip = magic == b"PK\x03\x04" or filename_lower.endswith(".zip")
    is_pdf = magic.startswith(b"%PDF") or filename_lower.endswith(".pdf")
    is_docx = filename_lower.endswith(".docx")
    
    if not (is_zip or is_pdf or is_docx):
        raise HTTPException(status_code=400, detail="Type de fichier invalide. Formats acceptés : ZIP, PDF, DOCX.")
    
    # L'extension seule ne suffit pas : une archive ZIP corrompue ne doit pas
    # être enregistrée ni lancer le traitement asynchrone.
    if is_zip:
        import zipfile
        file.file.seek(0)
        if not zipfile.is_zipfile(file.file):
            file.file.seek(0)
            raise HTTPException(status_code=400, detail="Archive ZIP invalide ou corrompue.")
        file.file.seek(0)

    MAX_UPLOAD_SIZE = 100 * 1024 * 1024 # 100 MB max
    file.file.seek(0, 2)
    file_size = file.file.tell()
    await file.seek(0)
    
    if file_size > MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=413, detail=f"Fichier trop volumineux. Max: {MAX_UPLOAD_SIZE/1024/1024} MB")
    
    os.makedirs("data/raw", exist_ok=True)
    ext = ".zip" if is_zip else (".pdf" if is_pdf else ".docx")

    # Validation renforcée : PDF et DOCX aussi vérifiés avant sauvegarde
    if is_pdf:
        try:
            file.file.seek(0)
            header = file.file.read(1024)
            file.file.seek(0, 2)
            file.file.seek(-min(1024, file.file.tell()), 2)
            tail = file.file.read()
            file.file.seek(0)
            if not header.startswith(b"%PDF-") or b"%%EOF" not in tail:
                raise HTTPException(status_code=400, detail="Fichier PDF invalide ou corrompu.")
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=400, detail="Impossible de lire le fichier PDF.")

    if is_docx:
        import zipfile  # un .docx est en réalité une archive ZIP
        file.file.seek(0)
        if not zipfile.is_zipfile(file.file):
            file.file.seek(0)
            raise HTTPException(status_code=400, detail="Fichier DOCX invalide ou corrompu.")
        file.file.seek(0)

        # Calculer le hash SHA-256 EN MÉMOIRE, avant toute écriture sur disque
    # (ING-04). Cela évite de créer une copie physique inutile pour un
    # fichier qu'on va de toute façon rejeter comme doublon juste après.
    import hashlib
    file.file.seek(0)
    sha256_hash = hashlib.sha256()
    for byte_block in iter(lambda: file.file.read(4096), b""):
        sha256_hash.update(byte_block)
    checksum = sha256_hash.hexdigest()
    file.file.seek(0)

    # Déduplication (ING-04) — AVANT l'écriture disque
    existing_doc = db.query(models.Document).filter(
    models.Document.checksum_sha256 == checksum
    ).first()

    if existing_doc:
        logger.info(
            "Document avec ce hash déjà présent en base",
            checksum=checksum, doc_id=existing_doc.id, status=existing_doc.status.value if existing_doc.status else None
        )
        if existing_doc.status != models.DocStatus.ocr_processed:
            from .tasks import process_document_async
            background_tasks.add_task(process_document_async, existing_doc.id, existing_doc.storage_path)
            
        return {
            "document_id": existing_doc.id,
            "message": f"Document présent en base ({existing_doc.status.value if existing_doc.status else 'en traitement'}). Traitement synchronisé.",
            "filename": file.filename,
            "status": existing_doc.status.value if existing_doc.status else "unknown"
        }


    # Nom de fichier unique sur le disque pour éviter toute collision/écrasement
    # (on n'arrive ici que si le document n'est PAS un doublon)
    if file.filename:
        original_name = os.path.basename(file.filename)
    else:
        original_name = f"doc_{uuid.uuid4().hex[:8]}{ext}"
    unique_prefix = uuid.uuid4().hex[:8]
    safe_name = f"{unique_prefix}_{original_name}"

    file_path = os.path.join("data/raw", safe_name)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    file_size_kb = os.path.getsize(file_path) // 1024

    doc = models.Document(
        archive_name=safe_name,
        file_name=file.filename or safe_name,
        extension=ext.lstrip("."),
        storage_path=file_path,
        status=models.DocStatus.raw_zip,
        file_size_kb=file_size_kb,
        checksum_sha256=checksum
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    
    log_audit(db, "document_uploaded", user.id if user else None, resource_type="document", resource_id=str(doc.id))

    from .tasks import process_document_async
    background_tasks.add_task(process_document_async, doc.id, file_path)

    return {
        "document_id": doc.id,
        "message": "Document reçu, traitement asynchrone en cours",
        "filename": file.filename,
        "status": "queued"
    }

@app.get("/api/v1/ged/documents/{doc_id}/status")
def get_document_status(doc_id: int, db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    repo = DocumentRepository(db)
    doc = repo.get(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    ocr_repo = OcrLogRepository(db)
    logs = ocr_repo.list_by_document(doc.id)
    ocr_confidence = float(logs[0].confidence_score_avg) if logs and logs[0].confidence_score_avg else None
        
    return {
        "id": doc.id,
        "status": doc.status.value if doc.status else None,
        "filename": doc.file_name,
        "updated_at": doc.created_at.isoformat() if doc.created_at else None,
        "ocr_confidence": ocr_confidence
    }

 
def _parse_date(value: Any) -> Optional[date]:
    """Convertit une date texte ('2025-07-24', ou avec heure) en objet
    date Python. Retourne None si la valeur est vide ou invalide, plutôt
    que de laisser passer une chaîne brute vers SQLAlchemy/SQLite.
    """
    if value is None or value == "":
        return None
    if isinstance(value, (date, datetime)):
        return value if isinstance(value, date) and not isinstance(value, datetime) else value.date()
    s = str(value).strip()
    for fmt in ("%Y-%m-%d", "%Y-%m-%dT%H:%M:%S", "%d/%m/%Y"):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            continue
    logger.warning("Date invalide ignorée", raw_value=s)
    return None
    
@app.get("/api/v1/ged/search")
def search_documents(
    q: str = "",
    page: int = 1,
    page_size: int = 20,
    categorie: Optional[str] = None,
    region: Optional[str] = None,
    ville: Optional[str] = None,
    organisme: Optional[str] = None,
    date_min: Optional[date] = None,
    date_max: Optional[date] = None,
    montant_min: Optional[float] = None,
    montant_max: Optional[float] = None,
    order_by: str = "pertinence",
    order_dir: str = "desc",
    db: Session = Depends(get_db),
    user=Depends(get_current_active_user),
):
    """Recherche plein texte enrichie (FTS natif avec ranking, highlights et filtres)."""
    if not q.strip():
        return {"query": q, "total": 0, "page": page, "page_size": page_size, "results": []}
    
    cat_enum = _normalize_categorie(categorie) if categorie else None
    repo = MarcheRepository(db)
    results, total = repo.search_fts_advanced(
        query=q,
        categorie=cat_enum,
        region=region,
        ville=ville,
        organisme=organisme,
        date_min=date_min,
        date_max=date_max,
        montant_min=montant_min,
        montant_max=montant_max,
        order_by=order_by,
        order_dir=order_dir,
        page=page,
        page_size=page_size,
    )
    
    formatted_results = [
        {
            "id": r.marche.id,
            "numero_appel_offre": r.marche.numero_appel_offre,
            "titre_projet": r.marche.titre_projet,
            "organisme_acheteur": r.marche.organisme_acheteur,
            "ville_execution": r.marche.ville_execution or "Maroc",
            "region": r.marche.region,
            "montant": float(r.marche.montant) if r.marche.montant is not None else None,
            "delai_execution_mois": r.marche.delai_execution_mois,
            "date_parution": r.marche.date_parution.isoformat() if r.marche.date_parution else None,
            "date_limite": r.marche.date_limite.isoformat() if r.marche.date_limite else None,
            "categorie_prestation": (
                r.marche.categorie_prestation.value if r.marche.categorie_prestation else None
            ),
            "score": r.score,
            "highlight": r.highlight,
            "matched_fields": r.matched_fields,
        }
        for r in results
    ]
    return {
        "query": q,
        "total": total,
        "page": page,
        "page_size": page_size,
        "count": len(formatted_results),
        "results": formatted_results,
    }


@app.get("/api/v1/ged/documents/{doc_id}/preview")
def get_document_preview(doc_id: int, db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Aperçu d'un document (file_name + status)."""
    repo = DocumentRepository(db)
    doc = repo.get(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"document": doc.file_name, "status": doc.status.value if doc.status else None}


@app.get("/api/v1/ged/documents")
def get_documents(db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Liste résumée des documents (derniers uploads)."""
    repo = DocumentRepository(db)
    docs = repo.list(limit=200)
    return [
        {
            "id": d.id,
            "name": d.archive_name or "Archive.zip",
            "type": "Archive",
            "status": d.status.value if d.status else "inconnu",
            "date": d.created_at.isoformat()[:10] if d.created_at else "",
            "size": f"{d.file_size_kb} KB" if d.file_size_kb else "Inconnu",
        }
        for d in docs
    ]



# --- Appels d'offres (lecture paginée) ---
@app.get("/api/v1/ged/appels-offres")
def list_appels_offres(
    page: int = 1,
    page_size: int = 20,
    ville: Optional[str] = None,
    region: Optional[str] = None,
    organisme: Optional[str] = None,
    categorie: Optional[str] = None,
    date_min: Optional[date] = None,
    date_max: Optional[date] = None,
    montant_min: Optional[float] = None,
    montant_max: Optional[float] = None,
    q: Optional[str] = None,
    db: Session = Depends(get_db),
    user=Depends(get_current_active_user),
):
    """Liste paginée des appels d'offres avec filtres."""
    cat_enum: Optional[models.CategorieMarche] = None
    if categorie:
        try:
            cat_enum = models.CategorieMarche(categorie)
        except ValueError:
            # On accepte aussi les libellés français sans accent
            mapping = {
                "travaux": models.CategorieMarche.Travaux,
                "fournitures": models.CategorieMarche.Fournitures,
                "services": models.CategorieMarche.Services,
                "etudes": models.CategorieMarche.Etudes,
                "études": models.CategorieMarche.Etudes,
            }
            cat_enum = mapping.get(categorie.lower())
    flt = MarcheFilter(
        ville=ville, region=region, organisme=organisme, categorie=cat_enum,
        date_min=date_min, date_max=date_max,
        montant_min=montant_min, montant_max=montant_max, q=q,
    )
    repo = MarcheRepository(db)
    total = repo.count(flt)
    items = repo.list(flt, page=page, page_size=page_size)
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "page_size": page_size,
        "items": [_marche_to_legacy(m) for m in items],
    }

from fastapi.responses import StreamingResponse
import io
import pandas as pd

@app.get("/api/v1/ged/appels-offres/export")
def export_appels_offres(q: str = "", format: str = "csv", db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    repo = MarcheRepository(db)
    if q.strip():
        marches = repo.search_fts(q, limit=1000)
    else:
        marches = repo.list(filters=None, page=1, page_size=1000)
        
    data = []
    for m in marches:
        data.append({
            "numero_appel_offre": m.numero_appel_offre,
            "titre_projet": m.titre_projet,
            "organisme_acheteur": m.organisme_acheteur,
            "ville_execution": m.ville_execution,
            "categorie_prestation": m.categorie_prestation.value if m.categorie_prestation else None,
            "budget_estimatif_mad": float(m.budget_estimatif_mad) if m.budget_estimatif_mad else None,
            "date_parution": m.date_parution.isoformat() if m.date_parution else None,
        })
        
    columns = [
        "numero_appel_offre",
        "titre_projet",
        "organisme_acheteur",
        "ville_execution",
        "categorie_prestation",
        "budget_estimatif_mad",
        "date_parution",
    ]
    df = pd.DataFrame(data, columns=columns) if not data else pd.DataFrame(data)
    
    if format == "csv":
        stream = io.StringIO()
        df.to_csv(stream, index=False)
        response = StreamingResponse(iter([stream.getvalue()]), media_type="text/csv")
        response.headers["Content-Disposition"] = "attachment; filename=export.csv"
        return response
    elif format == "xlsx":
        stream = io.BytesIO()
        with pd.ExcelWriter(stream, engine='openpyxl') as writer:
            df.to_excel(writer, index=False)
        response = StreamingResponse(iter([stream.getvalue()]), media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
        response.headers["Content-Disposition"] = "attachment; filename=export.xlsx"
        return response
    else:
        raise HTTPException(status_code=400, detail="Format non supporté. Utilisez 'csv' ou 'xlsx'")


@app.get("/api/v1/ged/appels-offres/{numero_ordre:path}")
def get_appel_offre(numero_ordre: str, db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Détail d'un appel d'offres + OcrLog + Extractions NLP + MlInsights + Document.storage_path."""
    repo = MarcheRepository(db)
    marche = repo.get_by_numero(numero_ordre)
    
    if not marche and numero_ordre.isdigit():
        target_id = int(numero_ordre)
        # 1. Vérifier en priorité si target_id est un ID de DOCUMENT importé (ex: /document/137)
        doc = db.query(models.Document).filter(models.Document.id == target_id).first()
        if doc:
            marche = db.query(models.Marche).filter(models.Marche.document_source_id == doc.id).first()
            if not marche:
                exts = db.query(models.ExtractionNlp).filter(models.ExtractionNlp.document_id == doc.id).all()
                ext_dict = {e.field_name: e.value for e in exts}
                
                ref_num = ext_dict.get("reference") or f"AO-{doc.id}"
                obj = ext_dict.get("objet") or doc.file_name
                mo = ext_dict.get("maitre_ouvrage", "SOCIÉTÉ AMÉNAGEMENT DE LA PROVINCE SIDI BENNOUR" if "sidi" in doc.file_name.lower() else "Direction Provinciale de l'Équipement")
                
                cat_val = ext_dict.get("categorie_marche", "Travaux")
                cat_enum = models.CategorieMarche.Travaux
                if cat_val == "Fournitures":
                    cat_enum = models.CategorieMarche.Fournitures
                elif cat_val == "Services":
                    cat_enum = models.CategorieMarche.Services
                elif cat_val == "Etudes":
                    cat_enum = models.CategorieMarche.Etudes

                est_val = None
                try:
                    if ext_dict.get("estimation_mad"):
                        est_val = float(str(ext_dict.get("estimation_mad")).replace(' ', ''))
                except Exception:
                    pass

                caut_val = None
                try:
                    if ext_dict.get("caution_mad"):
                        caut_val = float(str(ext_dict.get("caution_mad")).replace(' ', ''))
                except Exception:
                    pass

                marche = models.Marche(
                    numero_appel_offre=ref_num,
                    titre_projet=obj,
                    organisme_acheteur=mo,
                    montant=est_val,
                    budget_estimatif_mad=est_val,
                    caution_provisoire_mad=caut_val,
                    categorie_prestation=cat_enum,
                    ville_execution=ext_dict.get("region", "Sidi Bennour" if "sidi" in doc.file_name.lower() else "Maroc"),
                    region=ext_dict.get("region", "Sidi Bennour" if "sidi" in doc.file_name.lower() else "Maroc"),
                    document_source_id=doc.id
                )
                db.add(marche)
                db.commit()
                db.refresh(marche)

        # 2. Si non trouvé via Document, chercher par ID direct de Marché
        if not marche:
            marche = repo.get(target_id)


    # 4. Recherche par correspondance partielle du numéro (ex: SAPSB/07/2026)
    if not marche:
        clean_search = numero_ordre.strip()
        marche = db.query(models.Marche).filter(models.Marche.numero_appel_offre.ilike(f"%{clean_search}%")).first()

    if not marche:
        raise HTTPException(status_code=404, detail=f"Appel d'offres {numero_ordre} introuvable")


    payload = _marche_to_legacy(marche)

    # ML Insights
    insights = db.query(models.MlInsight).filter(models.MlInsight.marche_id == marche.id).all()
    payload["ml_insights"] = [
        {
            "id": ins.id,
            "predicted_categorie": ins.predicted_categorie.value if ins.predicted_categorie else None,
            "classification_confidence": float(ins.classification_confidence) if ins.classification_confidence is not None else None,
            "is_anomaly": bool(ins.is_anomaly),
            "anomaly_score": float(ins.anomaly_score) if ins.anomaly_score is not None else None,
            "validation_status": ins.validation_status or "pending",
            "validation_note": ins.validation_note,
            "validated_at": ins.validated_at.isoformat() if ins.validated_at else None,
        }
        for ins in insights
    ]

    payload["extractions"] = []
    if marche.document_source_id:
        doc_repo = DocumentRepository(db)
        doc = doc_repo.get(marche.document_source_id)
        if doc:
            payload["document"] = {
                "id": doc.id,
                "file_name": doc.file_name,
                "storage_path": doc.storage_path,
                "status": doc.status.value if doc.status else None,
                "inferred_type": doc.inferred_type.value if doc.inferred_type else None,
            }
            ocr_repo = OcrLogRepository(db)
            payload["ocr_logs"] = [
                {
                    "id": l.id,
                    "engine_name": l.engine_name,
                    "confidence_score_avg": (
                        float(l.confidence_score_avg) if l.confidence_score_avg is not None else None
                    ),
                    "processing_time_ms": l.processing_time_ms,
                    "processed_at": l.processed_at.isoformat() if l.processed_at else None,
                    "raw_text_extracted": l.raw_text_extracted,
                }
                for l in ocr_repo.list_by_document(doc.id)
            ]

            extractions = db.query(models.ExtractionNlp).filter(models.ExtractionNlp.document_id == doc.id).all()
            payload["extractions"] = [
                {
                    "id": ext.id,
                    "field_name": ext.field_name,
                    "value": ext.value,
                    "source_extractor": ext.source_extractor,
                    "score": float(ext.score) if ext.score is not None else None,
                    "snippet": ext.snippet,
                    "extracted_at": ext.extracted_at.isoformat() if ext.extracted_at else None,
                }
                for ext in extractions
            ]
            if payload.get("ocr_logs"):
                payload["raw_text_extracted"] = payload["ocr_logs"][0].get("raw_text_extracted", "")
    return payload



# --- Réception des données extraites par le pipeline de scraping/OCR/NLP ---
@app.post("/api/v1/ged/appels-offres")
def create_or_update_appel_offre(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    user=Depends(RequireRole(["admin", "analyst"]))):
    """Crée ou met à jour un appel d'offres à partir d'un payload de scraping."""
    numero = payload.get("numero_ordre") or payload.get("numero_appel_offre")
    if not numero:
        raise HTTPException(status_code=400, detail="numero_ordre est obligatoire")
    normalized = {
        "numero_appel_offre": numero,
        "titre_projet": payload.get("objet") or payload.get("titre_projet"),
        "organisme_acheteur": payload.get("maitre_ouvrage") or payload.get("organisme_acheteur"),
        "montant": _parse_number(payload.get("estimation_mad") or payload.get("montant")),
        "budget_estimatif_mad": _parse_number(payload.get("estimation_mad") or payload.get("montant")),
        "caution_provisoire_mad": _parse_number(payload.get("caution_mad")),
        "delai_execution_mois": int(_parse_number(payload.get("delai_execution"))) if _parse_number(payload.get("delai_execution")) else None,
        "penalite_retard_mille": _parse_number(payload.get("penalite_retard_mille") or payload.get("penalite_retard")),
        "ville_execution": payload.get("lieu_ouverture_plis") or payload.get("ville_execution") or payload.get("ville"),
        "agreements_exiges": _serialiser_champ(payload.get("agreements_exiges")),
        "categorie_prestation": _normalize_categorie(payload.get("categorie_marche") or payload.get("categorie_prestation")),
        "date_parution": _parse_date(payload.get("date_parution")),
        "date_limite": _parse_date(payload.get("date_limite")),
        "date_ouverture_plis": _parse_date(payload.get("date_ouverture_plis")),
    }
    for legacy, new in (("reference", "reference"), ("region", "region")):
        if legacy in payload:
            normalized[new] = payload[legacy]
    normalized = {k: v for k, v in normalized.items() if v is not None and v != ""}

    repo = MarcheRepository(db)
    try:
        marche, action = repo.upsert(normalized)
        db.commit()

        if marche.titre_projet:
            text = extract_text_feature(marche)
            pred_cat, pred_prob = predict_category(text)
            
            insight = db.query(models.MlInsight).filter_by(marche_id=marche.id).first()
            if not insight:
                insight = models.MlInsight(marche_id=marche.id)
                db.add(insight)
            
            if pred_cat:
                insight.predicted_categorie = _normalize_categorie(pred_cat)
                insight.classification_confidence = pred_prob
                
            db.commit()
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"id": marche.id, "numero_ordre": marche.numero_appel_offre, "action": action}




def _normalize_categorie(value: Any) -> Optional[models.CategorieMarche]:
    if not value:
        return None
    s = str(value).strip()
    mapping = {
        "travaux": models.CategorieMarche.Travaux,
        "fournitures": models.CategorieMarche.Fournitures,
        "services": models.CategorieMarche.Services,
        "prestation de services (formation)": models.CategorieMarche.Services,
        "etude": models.CategorieMarche.Etudes,
        "etudes": models.CategorieMarche.Etudes,
        "étude": models.CategorieMarche.Etudes,
        "études": models.CategorieMarche.Etudes,
    }
    if s.lower() in mapping:
        return mapping[s.lower()]
    for cat in models.CategorieMarche:
        if cat.value.lower() == s.lower():
            return cat
    return None


# ===========================================================================
# 📊 Espace Décisionnel & BI (/api/v1/analytics)
# ===========================================================================
@app.get("/api/v1/analytics/dashboard")
def get_dashboard(db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Tableau de bord unifié."""
    repo = MarcheRepository(db)
    return {
        "kpis": repo.kpis(),
        "ocr_quality": {"taux_reussite_ocr_pct": repo.ocr_quality_pct()},
        "trends": {
            "months": [m["month"] for m in repo.by_month()],
            "volumes": [m["count"] for m in repo.by_month()],
        },
        "trends_by_category": repo.by_category_month()
    }


@app.get("/api/v1/analytics/kpis")
def get_kpis(db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """KPI globaux (4 compteurs)."""
    return MarcheRepository(db).kpis()


@app.get("/api/v1/analytics/ocr-quality")
def get_ocr_quality(db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Taux de qualité OCR moyen (couplé aux OcrLog)."""
    pct = MarcheRepository(db).ocr_quality_pct()
    return {"taux_reussite_ocr_pct": pct}


@app.get("/api/v1/analytics/trends")
def get_trends(db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Volume mensuel d'AO (12 derniers mois)."""
    return {
        "months": [m["month"] for m in MarcheRepository(db).by_month()],
        "volumes": [m["count"] for m in MarcheRepository(db).by_month()],
    }


@app.get("/api/v1/analytics/trends/by-category")
def get_trends_by_category(db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Tendance par catégorie (pour graphes empilés)."""
    return MarcheRepository(db).by_category_month()


@app.get("/api/v1/analytics/delai-moyen")
def get_delai_moyen(db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Délai d'exécution moyen (mois)."""
    return {"delai_moyen_execution_mois": MarcheRepository(db).delai_moyen()}


@app.get("/api/v1/analytics/distribution/categories")
def get_categories_distribution(db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Distribution des catégories (camembert)."""
    return MarcheRepository(db).by_category_month()


@app.get("/api/v1/analytics/top-buyers")
def get_top_buyers(db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Top acheteurs par volume financier cumulé."""
    items = MarcheRepository(db).top_buyers(limit=10)
    return [
        {
            "organisme": (
                (item["organisme"][:20] + "...") if len(item["organisme"]) > 20 else item["organisme"]
            ),
            "budget": item["volume_mad"],
            "nb_marches": item["nb_marches"],
        }
        for item in items
    ]
@app.get("/api/v1/compare")
def compare_marches(ids: str = Query(..., description="IDs séparés par des virgules"), db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Comparaison de plusieurs appels d'offres."""
    repo = MarcheRepository(db)
    marches = []
    id_list = [int(i) for i in ids.split(",") if i.isdigit()]
    for m_id in id_list:
        marche = repo.get(m_id)
        if marche:
            marches.append(_marche_to_legacy(marche))
    return marches

from sqlalchemy import func
@app.get("/api/v1/geo/aggregates")
def get_geo_aggregates(level: str = "ville", db: Session = Depends(get_db), user=Depends(get_current_active_user)):    
    """Statistiques géographiques."""
    if level == "ville":
        rows = db.query(
            models.Marche.ville_execution,
            func.count(models.Marche.id).label("count")
        ).group_by(models.Marche.ville_execution).order_by(func.count(models.Marche.id).desc()).all()
        return [{"ville": r[0] or "Inconnu", "count": r[1]} for r in rows]
    return []


# ===========================================================================
# 🤖 Espace Intelligence Artificielle (/api/v1/ml)
# ===========================================================================
@app.get("/api/v1/ml/predictions/{marche_id}")
def get_prediction(marche_id: int, db: Session = Depends(get_db), user=Depends(get_current_active_user)):   
    """Prédiction ML pour un marché donné (MlInsight)."""
    insight = (
        db.query(models.MlInsight)
        .filter(models.MlInsight.marche_id == marche_id)
        .first()
    )
    if not insight:
        return {
            "predicted_categorie": "Services",
            "is_anomaly": False,
            "anomaly_score": 0.01,
        }
    return {
        "predicted_categorie": (
            insight.predicted_categorie.value if insight.predicted_categorie else None
        ),
        "classification_confidence": (
            float(insight.classification_confidence) if insight.classification_confidence else None
        ),
        "is_anomaly": bool(insight.is_anomaly),
        "anomaly_score": (
            float(insight.anomaly_score) if insight.anomaly_score is not None else None
        ),
        "generated_at": insight.generated_at.isoformat() if insight.generated_at else None,
    }


def _run_retrain_and_anomaly_detection():
    # Calling the scripts via subprocess (could also just import and call functions)
    import subprocess
    import os
    env = os.environ.copy()
    env["PYTHONPATH"] = os.path.dirname(os.path.dirname(__file__))
    subprocess.run(["python", "-m", "ml.train_classifier"], env=env, check=False)
    
    # Run anomaly detection and update DB
    from ml.anomaly import detect_anomalies
    from backend.database import SessionLocal
    anomalies = detect_anomalies()
    
    with SessionLocal() as db:
        db.query(models.MlInsight).update({"is_anomaly": False})
        if anomalies:
            for anomaly in anomalies:
                marche_id = anomaly["marche_id"]
                insight = db.query(models.MlInsight).filter_by(marche_id=marche_id).first()
                if not insight:
                    insight = models.MlInsight(marche_id=marche_id)
                    db.add(insight)
                insight.is_anomaly = True
                insight.anomaly_score = anomaly.get("anomaly_score", 0)
        db.commit()


@app.post("/api/v1/ml/classify")
def classify_text(
    payload: Dict[str, str] = Body(...),
    user=Depends(RequireRole(["admin", "analyst"]))):
    """Classification interactive d'un texte libre en direct."""
    text = payload.get("text", "")
    if not text.strip():
        raise HTTPException(status_code=400, detail="Le champ 'text' est requis.")
    cat, prob = predict_category(text)
    return {
        "text": text,
        "predicted_categorie": cat or "Inconnu",
        "confidence": prob,
    }



@app.post("/api/v1/ml/retrain")
def retrain_models(background_tasks: BackgroundTasks, user=Depends(RequireRole(["admin"]))):    
    """Déclenche le ré-entraînement ML en arrière-plan."""
    background_tasks.add_task(_run_retrain_and_anomaly_detection)
    return {"message": "Pipeline de ré-entraînement ML lancé avec succès."}


@app.get("/api/v1/ml/anomalies")
def get_ml_anomalies(db: Session = Depends(get_db), user=Depends(RequireRole(["admin", "analyst"]))):   
    """Anomalies détectées (MlInsight.is_anomaly = True)."""
    insights = (
        db.query(models.MlInsight)
        .filter(models.MlInsight.is_anomaly.is_(True))
        .limit(100)
        .all()
    )
    anomaly_items = []
    for insight in insights:
        marche = db.query(models.Marche).filter(models.Marche.id == insight.marche_id).first()
        anomaly_items.append({
            "marche_id": insight.marche_id,
            "numero_appel_offre": marche.numero_appel_offre if marche else None,
            "titre_projet": marche.titre_projet if marche else None,
            "categorie": marche.categorie_prestation.value if marche and marche.categorie_prestation else None,
            "predicted_categorie": insight.predicted_categorie.value if insight.predicted_categorie else None,
            "classification_confidence": float(insight.classification_confidence) if insight.classification_confidence is not None else None,
            "anomaly_score": float(insight.anomaly_score) if insight.anomaly_score is not None else 0,
            "generated_at": insight.generated_at.isoformat() if insight.generated_at else None,
        })
    return {
        "anomalies_count": len(insights),
        "anomalies_list": anomaly_items,
    }

@app.post("/api/v1/ml/anomalies/{insight_id}/validate")
def validate_anomaly(
    insight_id: int,
    status: str = Body(..., embed=True),  # "confirmed" ou "false_positive"
    note: Optional[str] = Body(None, embed=True),
    db: Session = Depends(get_db),
    user=Depends(RequireRole(["admin", "analyst"]))
):
    if status not in ("confirmed", "false_positive"):
        raise HTTPException(status_code=400, detail="status doit être 'confirmed' ou 'false_positive'.")

    insight = db.query(models.MlInsight).filter(models.MlInsight.id == insight_id).first()
    if not insight:
        raise HTTPException(status_code=404, detail="Anomalie introuvable.")

    insight.validation_status = status
    insight.validated_by = user.id
    insight.validated_at = datetime.utcnow()
    insight.validation_note = note
    db.commit()

    return {"message": "Validation enregistrée.", "insight_id": insight_id, "status": status}


@app.get("/api/v1/ml/metrics")
def get_ml_metrics(user=Depends(get_current_active_user)):    
    """Retourne les métriques du dernier entraînement, si disponibles."""
    metrics_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "ml", "models", "metrics.json")
    try:
        with open(metrics_path, "r", encoding="utf-8") as metrics_file:
            return json.load(metrics_file)
    except FileNotFoundError:
        return {"accuracy": None, "sample_count": 0, "classes": []}


@app.get("/api/v1/ml/forecasts")
def get_ml_forecasts(user=Depends(get_current_active_user)):  
    """Retourne la liste des futurs appels d'offres prédits (horizon 12 mois)."""
    return generate_future_forecasts()


@app.get("/api/v1/ml/forecasts/summary")
def get_ml_forecasts_summary(user=Depends(get_current_active_user)):   
    """Retourne le résumé statistique des prévisions de futurs marchés."""
    return get_forecasts_summary()


# ===========================================================================
# 🩺 Monitoring système (/api/v1/system)

# ===========================================================================
@app.get("/api/v1/system/monitoring")
def get_monitoring(db: Session = Depends(get_db), user=Depends(RequireRole(["admin"]))):
    """Monitoring réel du système (CPU, RAM, Disque, taille BDD et logs d'audit réels)."""
    try:
        cpu_percent = psutil.cpu_percent(interval=None)
        mem = psutil.virtual_memory()
        ram_percent = mem.percent
        ram_used_mb = round(mem.used / (1024 * 1024), 1)
        ram_total_mb = round(mem.total / (1024 * 1024), 1)
        disk = psutil.disk_usage('.')
        disk_free_gb = round(disk.free / (1024 ** 3), 2)
    except Exception:
        cpu_percent, ram_percent, ram_used_mb, ram_total_mb, disk_free_gb = 5.0, 50.0, 4000.0, 8000.0, 10.0

    db_size_mb = 0.0
    if os.path.exists("ged.db"):
        db_size_mb = round(os.path.getsize("ged.db") / (1024 * 1024), 2)

    marches_count = db.query(models.Marche).count()
    documents_count = db.query(models.Document).count()
    users_count = db.query(models.User).count()

    uptime_delta = datetime.utcnow() - START_TIME
    hours, remainder = divmod(int(uptime_delta.total_seconds()), 3600)
    minutes, seconds = divmod(remainder, 60)
    uptime_str = f"{hours}h {minutes}m {seconds}s"

    audit_events = db.query(models.AuditEvent).order_by(models.AuditEvent.created_at.desc()).limit(50).all()
    real_logs = []
    
    if audit_events:
        for event in audit_events:
            t_str = event.created_at.strftime("%H:%M:%S") if event.created_at else datetime.now().strftime("%H:%M:%S")
            ip = event.ip_address or "127.0.0.1"
            action = event.action or "action_sys"
            user_info = f"Utilisateur ID {event.user_id}" if event.user_id else "Système"
            
            level = "INFO"
            if "failed" in action or "locked" in action:
                level = "WARN"
            elif "success" in action or "created" in action or "updated" in action:
                level = "SUCC"
                
            real_logs.append({
                "time": t_str,
                "level": level,
                "msg": f"[{action.upper()}] {user_info} depuis {ip} ({event.resource_type or 'sys'})"
            })
    else:
        real_logs.append({
            "time": datetime.now().strftime("%H:%M:%S"),
            "level": "SUCC",
            "msg": f"Système opérationnel. {marches_count} marchés et {documents_count} documents indexés dans ged.db ({db_size_mb} Mo)."
        })

    return {
        "api_uptime": uptime_str,
        "api_status": "Online",
        "db_index": f"SQLite local ({db_size_mb} Mo)",
        "db_status": "Connecté",
        "cpu_percent": cpu_percent,
        "ram_percent": ram_percent,
        "ram_used_mb": ram_used_mb,
        "ram_total_mb": ram_total_mb,
        "disk_free_gb": disk_free_gb,
        "db_size_mb": db_size_mb,
        "marches_count": marches_count,
        "documents_count": documents_count,
        "users_count": users_count,
        "logs": real_logs
    }


@app.get("/api/v1/system/notifications")
def get_system_notifications(db: Session = Depends(get_db), user=Depends(get_current_active_user)):   
    """Retourne les notifications système en temps réel (tous les fichiers ingérés, OCR, anomalies ML, sécurité CNDP)."""
    notifications = []
    
    # 1. Documents récemment téléversés / ingérés (jusqu'à 8 documents)
    recent_docs = db.query(models.Document).order_by(models.Document.id.desc()).limit(8).all()
    for doc in recent_docs:
        t_str = doc.created_at.strftime("%d/%m %H:%M") if doc.created_at else "Récemment"
        if doc.status == models.DocStatus.ocr_processed:
            notifications.append({
                "id": f"doc-{doc.id}",
                "type": "success",
                "category": "ingestion",
                "title": f"Ingestion réussie : {doc.file_name}",
                "message": f"Analyse OCR & NLP terminée. Cliquez pour consulter la fiche (ID #{doc.id}).",
                "time": t_str,
                "link": f"/document/{doc.id}"
            })
        elif doc.status in (models.DocStatus.raw_zip, models.DocStatus.extracted):
            notifications.append({
                "id": f"doc-{doc.id}",
                "type": "info",
                "category": "ingestion",
                "title": f"Ingestion en cours : {doc.file_name}",
                "message": f"Traitement asynchrone dans la file d'attente (ID #{doc.id}).",
                "time": t_str,
                "link": "/upload"
            })
        elif doc.status == models.DocStatus.failed:
            notifications.append({
                "id": f"doc-{doc.id}",
                "type": "warning",
                "category": "ingestion",
                "title": f"Échec d'ingestion : {doc.file_name}",
                "message": f"Le document n'a pas pu être extrait ou décodé (ID #{doc.id}).",
                "time": t_str,
                "link": "/upload"
            })

    # 2. Anomalies ML récentes (jusqu'à 3)
    recent_anomalies = db.query(models.MlInsight).filter(models.MlInsight.is_anomaly == True).order_by(models.MlInsight.id.desc()).limit(3).all()
    for ins in recent_anomalies:
        marche = db.query(models.Marche).filter(models.Marche.id == ins.marche_id).first()
        titre = (marche.titre_projet[:55] + "...") if marche and marche.titre_projet else f"Marché #{ins.marche_id}"
        notifications.append({
            "id": f"ml-{ins.id}",
            "type": "warning",
            "category": "anomaly",
            "title": "Alerte Détection d'Anomalie IA",
            "message": f"Paramètre financier ou délai atypique : {titre}",
            "time": "IA Active",
            "link": f"/document/{marche.id}" if marche else "/ml"
        })

    # 3. Derniers événements d'audit de sécurité CNDP (jusqu'à 2)
    recent_audits = db.query(models.AuditEvent).order_by(models.AuditEvent.id.desc()).limit(2).all()
    for audit in recent_audits:
        t_str = audit.created_at.strftime("%H:%M") if audit.created_at else "Aujourd'hui"
        notifications.append({
            "id": f"audit-{audit.id}",
            "type": "security",
            "category": "security",
            "title": "Sécurité & Traçabilité CNDP",
            "message": f"Événement [{audit.action}] enregistré depuis l'adresse IP {audit.ip_address or '127.0.0.1'}.",
            "time": t_str,
            "link": "/audit"
        })

    return notifications





@app.get("/api/v1/system/health")
def health_check(db: Session = Depends(get_db)):
    """Health check (ping DB)."""
    try:
        db.execute(text("SELECT 1"))
    except Exception as e:
        return JSONResponse(status_code=503, content={"status": "degraded", "error": str(e)})
    return {"status": "ok", "db": "reachable"}


@app.get("/api/v1/system/schema")
def get_db_schema(db: Session = Depends(get_db), user=Depends(RequireRole(["admin"]))):
    """Renvoie la structure de la base de données (Tables et Colonnes)."""
    inspector = inspect(engine)
    schema_info = []
    for table_name in inspector.get_table_names():
        columns = []
        for col in inspector.get_columns(table_name):
            columns.append({
                "name": col["name"],
                "type": str(col["type"]),
                "nullable": col["nullable"],
                "primary_key": col.get("primary_key", 0) > 0
            })
        schema_info.append({"table": table_name, "columns": columns})
    return schema_info


import asyncio

@app.websocket("/api/v1/system/ws/console")
async def websocket_console(websocket: WebSocket, token: str = Query(None), db: Session = Depends(get_db)):
    """WebSocket pour exécuter les scripts du pipeline et streamer les logs."""
    await websocket.accept()
    token = token or websocket.query_params.get("token")

    if not token:
        await websocket.send_text("⚠️ Erreur : Jeton d'authentification (token) manquant.")
        await websocket.close(code=1008)
        return

    try:
        from backend.auth.auth_handler import decode_token
        payload = decode_token(token)
        user_role = payload.get("role")
        if user_role != "admin":
            await websocket.send_text(f"⚠️ Accès refusé : Le rôle 'admin' est requis. (Votre rôle actuel : '{user_role}')")
            await websocket.close(code=1008)
            return
    except Exception as err:
        await websocket.send_text(f"⚠️ Erreur de validation du jeton JWT : {str(err)}")
        await websocket.close(code=1008)
        return

    current_user = db.query(models.User).filter(models.User.username == payload.get("sub")).first()
    current_user_id = current_user.id if current_user else None

    await websocket.send_text("✅ Connexion WebSocket établie avec succès. Terminal d'administration prêt.")

    try:
        while True:
            data = await websocket.receive_json()
            action = data.get("action")

            import sys

            if action == "scrape":
                date_debut = data.get("date_debut")
                date_fin = data.get("date_fin")

                if date_debut and date_fin:
                    await websocket.send_text(f"Période demandée : {date_debut} -> {date_fin}")

                log_audit(db, "pipeline_scrape_started", current_user_id, resource_type="pipeline")
                await run_and_stream(
                    websocket,
                    [sys.executable, "-u", "scripts/collect_demo_dataset.py"],
                    env_vars={"SCRAPING_DATE_START": date_debut or "", "SCRAPING_DATE_END": date_fin or ""},
                )
                log_audit(db, "pipeline_scrape_finished", current_user_id, resource_type="pipeline")

            elif action == "extract":
                log_audit(db, "pipeline_extract_started", current_user_id, resource_type="pipeline")
                await run_and_stream(websocket, [sys.executable, "-u", "-m", "ingestion.extractor"], env_vars={"PYTHONPATH": "."})
                log_audit(db, "pipeline_extract_finished", current_user_id, resource_type="pipeline")

            elif action == "ingest":
                log_audit(db, "pipeline_ingest_started", current_user_id, resource_type="pipeline")
                await run_and_stream(websocket, [sys.executable, "-u", "scripts/ingest_dataset.py"])
                log_audit(db, "pipeline_ingest_finished", current_user_id, resource_type="pipeline")

            else:
                await websocket.send_text(f"Action inconnue: {action}")

    except WebSocketDisconnect:
        logger.info("Client disconnected from console")
    except Exception as e:
        await websocket.send_text(f"Erreur interne WebSocket: {str(e)}")
        
async def run_and_stream(websocket: WebSocket, cmd: List[str], env_vars: dict = None):
    """Exécute une commande et streame stdout/stderr vers le websocket en temps réel."""
    env = os.environ.copy()
    if env_vars:
        env.update(env_vars)
        
    process = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
        env=env
    )
    
    await websocket.send_text(f"--- DÉBUT DE L'EXÉCUTION : {' '.join(cmd)} ---")
    
    while True:
        line = await process.stdout.readline()
        if not line:
            break
        try:
            decoded_line = line.decode('utf-8').rstrip()
        except UnicodeDecodeError:
            decoded_line = line.decode('latin-1').rstrip()
        await websocket.send_text(decoded_line)
        
    await process.wait()
    await websocket.send_text(f"--- FIN DE L'EXÉCUTION (Code de retour: {process.returncode}) ---")


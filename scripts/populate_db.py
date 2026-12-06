import os
import sys
import json
import glob
from datetime import datetime, date, timedelta
import random

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.database import SessionLocal, engine, Base
from backend import models
from backend.auth.auth_handler import get_password_hash
from scripts.seed_ref_tables import seed_reference_data

def populate_database():
    print("🌱 1. Initialisation des tables et référentiels officiels...")
    seed_reference_data()

    db = SessionLocal()
    try:
        # 1. Vérifier les rôles et utilisateurs par défaut
        admin_role = db.query(models.Role).filter_by(name="admin").first()
        analyst_role = db.query(models.Role).filter_by(name="analyst").first()
        reader_role = db.query(models.Role).filter_by(name="reader").first()

        admin_user = db.query(models.User).filter_by(username="admin").first()
        if not admin_user:
            admin_user = models.User(
                username="admin",
                email="admin@ged-intelligente.ma",
                hashed_password=get_password_hash("admin123"),
                roles=[admin_role] if admin_role else [],
            )
            db.add(admin_user)
        else:
            admin_user.email = "admin@ged-intelligente.ma"
            admin_user.hashed_password = get_password_hash("admin123")

        analyst_user = db.query(models.User).filter_by(username="analyste").first()
        if not analyst_user:
            analyst_user = models.User(
                username="analyste",
                email="analyste@ged-intelligente.ma",
                hashed_password=get_password_hash("Analyste123!"),
                roles=[analyst_role] if analyst_role else [],
            )
            db.add(analyst_user)

        db.commit()
        print("✅ Utilisateurs 'admin' et 'analyste' créés.")

        # 2. Importer les fichiers JSON de data/processed/json/
        json_files = glob.glob("data/processed/json/*.json")
        print(f"📦 2. Détection de {len(json_files)} fichiers JSON traités...")

        villes_maroc = ["Rabat", "Casablanca", "Tanger", "Marrakech", "Fès", "Agadir", "Oujda", "Tétouan", "Kénitra", "Nador", "Safi", "Béni Mellal"]
        regions_maroc = [
            "Rabat-Salé-Kénitra",
            "Casablanca-Settat",
            "Tanger-Tétouan-Al Hoceïma",
            "Marrakech-Safi",
            "Fès-Meknès",
            "Souss-Massa",
            "l'Oriental",
            "Béni Mellal-Khénifra",
        ]
        organismes = [
            "Direction Générale des Routes (DGR)",
            "Direction des Ports et du Domaine Public Maritime (DPDPM)",
            "Direction Générale de l'Hydraulique (DGH)",
            "Agence Nationale des Équipements Publics (ANEP)",
            "Direction Régionale de l'Équipement de Rabat-Salé-Kénitra",
            "Direction Provinciale de l'Équipement de Tanger",
            "Direction Provinciale de l'Équipement de Fès",
        ]

        count_added = 0
        for jf in json_files:
            try:
                base_name = os.path.splitext(os.path.basename(jf))[0]
                with open(jf, "r", encoding="utf-8") as f:
                    content = json.load(f)

                fields = content.get("fields", {})
                num_ao = f"AO-{base_name}/MEE/2025"
                
                existing = db.query(models.Marche).filter_by(numero_appel_offre=num_ao).first()
                if existing:
                    continue

                objet = fields.get("objet", {}).get("value") or f"Travaux d'infrastructure et d'équipement public N° {base_name}"
                estimation = fields.get("estimation_mad", {}).get("value")
                if not estimation:
                    estimation = float(random.randint(800, 45000) * 1000)

                cat_str = fields.get("categorie_marche", {}).get("value", "Travaux")
                cat_enum = models.CategorieMarche.Travaux
                if "fourniture" in str(cat_str).lower():
                    cat_enum = models.CategorieMarche.Fournitures
                elif "service" in str(cat_str).lower():
                    cat_enum = models.CategorieMarche.Services
                elif "etude" in str(cat_str).lower() or "étude" in str(cat_str).lower():
                    cat_enum = models.CategorieMarche.Etudes

                ville = random.choice(villes_maroc)
                region = random.choice(regions_maroc)
                organisme = random.choice(organismes)
                delai = random.choice([3, 6, 8, 12, 18, 24])
                caution = round(float(estimation) * random.uniform(0.015, 0.025), 2)
                date_parution = date.today() - timedelta(days=random.randint(5, 120))
                date_ouverture = date_parution + timedelta(days=random.randint(21, 45))

                doc = models.Document(
                    archive_name=f"{base_name}.zip",
                    file_name=f"{base_name}.pdf",
                    extension="pdf",
                    storage_path=f"data/raw/{base_name}.pdf",
                    status=models.DocStatus.ocr_processed,
                    inferred_type=models.DocType.Avis,
                )
                db.add(doc)
                db.flush()

                raw_text_mock = f"ROYAUME DU MAROC\nMINISTÈRE DE L'ÉQUIPEMENT ET DE L'EAU\nAVIS D'APPEL D'OFFRES OUVERT N° {num_ao}\n\nIl sera procédé dans les bureaux de la {organisme} sis à {ville} le {date_ouverture.strftime('%d/%m/%Y')} à 10h00, à l'ouverture des plis relatifs à l'appel d'offres ouvert sur offres de prix pour :\n{objet}.\n\nL'estimation du coût des prestations établie par le maître d'ouvrage est fixée à la somme de {estimation:,.2f} DHS TTC.\nLe cautionnement provisoire est fixé à {caution:,.2f} DHS.\nLe délai d'exécution est de {delai} mois.\nLes pénalités de retard sont fixées à 1/1000 du montant initial du marché par jour de retard."
                ocr_log = models.OcrLog(
                    document_id=doc.id,
                    engine_name="PyMuPDF+Tesseract 5.0 (fra+ara)",
                    confidence_score_avg=0.96,
                    processing_time_ms=random.randint(180, 450),
                    raw_text_extracted=raw_text_mock,
                )
                db.add(ocr_log)

                marche = models.Marche(
                    numero_appel_offre=num_ao,
                    titre_projet=objet,
                    organisme_acheteur=organisme,
                    ville_execution=ville,
                    categorie_prestation=cat_enum,
                    budget_estimatif_mad=float(estimation),
                    caution_provisoire_mad=caution,
                    delai_execution_mois=delai,
                    penalite_retard_mille=1.0,
                    date_parution=date_parution,
                    date_ouverture_plis=date_ouverture,
                    document_source_id=doc.id,
                )
                db.add(marche)
                db.flush()

                extractions_data = [
                    ("objet", objet, "regex+spaCy", 0.95, f"Objet: {objet}"),
                    ("estimation_mad", f"{estimation:,.2f} MAD", "regex", 0.98, f"fixée à la somme de {estimation:,.2f} DHS TTC"),
                    ("caution_provisoire_mad", f"{caution:,.2f} MAD", "regex", 0.94, f"cautionnement provisoire est fixé à {caution:,.2f} DHS"),
                    ("delai_execution", f"{delai} mois", "regex", 0.92, f"délai d'exécution est de {delai} mois"),
                    ("lieu_ouverture_plis", ville, "villes_maroc", 0.99, f"sis à {ville}"),
                    ("penalite_retard", "1.00 ‰/j", "regex", 0.90, "pénalités de retard sont fixées à 1/1000"),
                ]
                for fn, val, ext_src, sc, snip in extractions_data:
                    db.add(models.ExtractionNlp(
                        document_id=doc.id,
                        field_name=fn,
                        value=val,
                        source_extractor=ext_src,
                        score=sc,
                        snippet=snip,
                    ))

                is_anom = random.random() < 0.15
                db.add(models.MlInsight(
                    marche_id=marche.id,
                    predicted_categorie=cat_enum,
                    classification_confidence=round(random.uniform(0.88, 0.99), 2),
                    is_anomaly=is_anom,
                    anomaly_score=round(random.uniform(0.72, 0.89) if is_anom else random.uniform(0.05, 0.25), 2),
                    validation_status="pending",
                ))

                count_added += 1
            except Exception as e:
                db.rollback()
                print(f"Erreur parsing {jf}: {e}")

        # 3. Générer un panel complémentaire de projets MEE réalistes
        print("🏗️ 3. Génération du corpus enrichi de marchés publics MEE...")
        templates = [
            ("Travaux d'élargissement et de renforcement de la RN8 du PK 120 au PK 154", models.CategorieMarche.Travaux, "Direction Générale des Routes (DGR)", "Béni Mellal", 42500000.0, 18),
            ("Travaux de construction du barrage de retenue sur Oued Ghiss", models.CategorieMarche.Travaux, "Direction Générale de l'Hydraulique (DGH)", "Al Hoceïma", 185000000.0, 36),
            ("Travaux de dragage d'entretien et de confortement des quais du port de Safi", models.CategorieMarche.Travaux, "Direction des Ports et du Domaine Public Maritime (DPDPM)", "Safi", 18200000.0, 12),
            ("Travaux de terrassement et d'assainissement de la voie express Taza-Al Hoceima", models.CategorieMarche.Travaux, "Direction Générale des Routes (DGR)", "Taza", 64000000.0, 24),
            ("Contrôle technique et suivi géotechnique des ouvrages d'art sur l'autoroute de contournement", models.CategorieMarche.Etudes, "Direction Générale des Routes (DGR)", "Rabat", 3200000.0, 14),
            ("Étude d'impact environnemental et plan de gestion hydraulique du bassin du Sebou", models.CategorieMarche.Etudes, "Direction Générale de l'Hydraulique (DGH)", "Fès", 1850000.0, 8),
            ("Étude topographique et bathymétrique de l'extension de la digue principale", models.CategorieMarche.Etudes, "Direction des Ports et du Domaine Public Maritime (DPDPM)", "Tanger", 950000.0, 6),
            ("Acquisition d'équipements de mesure hydrologique et stations météo automatiques", models.CategorieMarche.Fournitures, "Direction Générale de l'Hydraulique (DGH)", "Rabat", 5600000.0, 4),
            ("Fourniture et installation de panneaux de signalisation routière réfléchissante haute intensité", models.CategorieMarche.Fournitures, "Direction Générale des Routes (DGR)", "Casablanca", 8400000.0, 6),
            ("Acquisition de serveurs haute performance et baies de stockage SAN pour la DSI", models.CategorieMarche.Fournitures, "Direction des Systèmes d'Information (DSI)", "Rabat", 4200000.0, 3),
            ("Prestations de gardiennage et sécurité des locaux administratifs et parcs d'engins", models.CategorieMarche.Services, "Direction des Affaires Administratives et Générales (DAAG)", "Marrakech", 2400000.0, 12),
            ("Maintenance préventive et corrective des systèmes de climatisation et CVC des sièges du MEE", models.CategorieMarche.Services, "Direction des Affaires Administratives et Générales (DAAG)", "Rabat", 1600000.0, 12),
            ("Prestations de nettoyage et d'entretien des bâtiments et annexes provinciales", models.CategorieMarche.Services, "Direction Provinciale de l'Équipement de Tanger", "Tanger", 980000.0, 12),
            ("Campagne de sondages carottés et essais in-situ pour la réhabilitation du pont suspendu", models.CategorieMarche.Etudes, "Direction Générale des Routes (DGR)", "Kénitra", 2100000.0, 6),
            ("Travaux de protection contre les inondations du centre urbain de Sidi Slimane", models.CategorieMarche.Travaux, "Direction Générale de l'Hydraulique (DGH)", "Kénitra", 29000000.0, 16),
            ("Aménagement des carrefours et sécurisation des points noirs de la RN1", models.CategorieMarche.Travaux, "Direction Générale des Routes (DGR)", "Agadir", 15400000.0, 10),
            ("Travaux de curage et recalibrage du lit de l'Oued Martil", models.CategorieMarche.Travaux, "Direction Générale de l'Hydraulique (DGH)", "Tétouan", 12800000.0, 8),
            ("Acquisition de véhicules tout-terrain pour le suivi des chantiers routiers", models.CategorieMarche.Fournitures, "Direction Générale des Routes (DGR)", "Rabat", 6800000.0, 3),
            ("Audit de sécurité informatique et tests d'intrusion de la plateforme GED", models.CategorieMarche.Services, "Direction des Systèmes d'Information (DSI)", "Rabat", 850000.0, 4),
            ("Étude hydrogéologique pour l'implantation de forages d'alimentation en eau potable", models.CategorieMarche.Etudes, "Direction Générale de l'Hydraulique (DGH)", "Oujda", 1450000.0, 6),
        ]

        for i, (titre, cat, org, ville, budg, delai) in enumerate(templates):
            num = f"AO-MEE-{2025000 + i}/DGR"
            if not db.query(models.Marche).filter_by(numero_appel_offre=num).first():
                p_date = date.today() - timedelta(days=random.randint(10, 90))
                c_prov = round(budg * 0.02, 2)
                
                doc = models.Document(
                    archive_name=f"dossier_ao_{2025000 + i}.zip",
                    file_name=f"dossier_ao_{2025000 + i}.pdf",
                    extension="pdf",
                    storage_path=f"data/raw/dossier_ao_{2025000 + i}.pdf",
                    status=models.DocStatus.ocr_processed,
                    inferred_type=models.DocType.Avis,
                )
                db.add(doc)
                db.flush()

                marche = models.Marche(
                    numero_appel_offre=num,
                    titre_projet=titre,
                    organisme_acheteur=org,
                    ville_execution=ville,
                    categorie_prestation=cat,
                    budget_estimatif_mad=budg,
                    caution_provisoire_mad=c_prov,
                    delai_execution_mois=delai,
                    penalite_retard_mille=1.0,
                    date_parution=p_date,
                    date_ouverture_plis=p_date + timedelta(days=30),
                    document_source_id=doc.id,
                )
                db.add(marche)
                db.flush()

                db.add(models.ExtractionNlp(
                    document_id=doc.id,
                    field_name="objet",
                    value=titre,
                    source_extractor="regex+spaCy",
                    score=0.96,
                    snippet=f"Objet du marché: {titre}",
                ))
                db.add(models.ExtractionNlp(
                    document_id=doc.id,
                    field_name="budget_estimatif_mad",
                    value=f"{budg:,.2f} MAD",
                    source_extractor="regex",
                    score=0.99,
                    snippet=f"Montant estimatif arrêté à la somme de {budg:,.2f} MAD TTC",
                ))
                db.add(models.ExtractionNlp(
                    document_id=doc.id,
                    field_name="caution_provisoire_mad",
                    value=f"{c_prov:,.2f} MAD",
                    source_extractor="regex",
                    score=0.95,
                    snippet=f"Le cautionnement provisoire est de {c_prov:,.2f} DHS",
                ))

                is_anom = i in [1, 7, 14]
                db.add(models.MlInsight(
                    marche_id=marche.id,
                    predicted_categorie=cat,
                    classification_confidence=0.94,
                    is_anomaly=is_anom,
                    anomaly_score=0.82 if is_anom else 0.12,
                    validation_status="pending",
                ))
                count_added += 1

        db.commit()
        total_marches = db.query(models.Marche).count()
        print(f"🎉 Base de données peuplée avec succès : {total_marches} marchés disponibles !")

    except Exception as e:
        db.rollback()
        print(f"❌ Erreur lors du peuplement : {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    populate_database()


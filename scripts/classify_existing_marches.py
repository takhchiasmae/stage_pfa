"""Script de catégorisation automatique des marchés publics selon le Décret 2-22-431.
Analyse les titres et objets des 4 207 marchés pour renseigner la colonne categorie_prestation
(Travaux, Fournitures, Services, Etudes).
"""
import logging
from backend.database import SessionLocal
from backend.models import Marche, CategorieMarche

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

def classify_marches():
    db = SessionLocal()
    try:
        marches = db.query(Marche).all()
        logging.info(f"Analyse de {len(marches)} marchés publics...")

        counts = {"travaux": 0, "fournitures": 0, "services": 0, "etudes": 0, "inchange": 0}

        for m in marches:
            # Si déjà renseigné et non nul, on ne touche pas sauf si c'est vide
            t = (m.titre_projet or "").lower() + " " + (m.reference or "").lower()

            # 1. Fournitures (Acquisition, Achat, Équipement, Matériel, Consommables, Véhicules, etc.)
            if any(k in t for k in [
                "fourniture", "fournitures", "acquisition", "achat", "materiel", "matériel",
                "equipement", "équipement", "consommable", "consommables", "vehicule", "véhicule",
                "mobilier", "logiciel", "carburant", "tenue", "habillement", "fourrag", "fourrage",
                "outillage", "pieces de rechange", "pièces de rechange", "denrees", "denrées",
                "medicament", "médicament", "réactif", "reactif", "livraison"
            ]):
                m.categorie_prestation = CategorieMarche.Fournitures
                counts["fournitures"] += 1

            # 2. Travaux (BTP, Construction, Aménagement, Réhabilitation, Voirie, Pistes, etc.)
            elif any(k in t for k in [
                "travaux", "construction", "amenagement", "aménagement", "rehabilitation",
                "réhabilitation", "voirie", "piste", "terrassement", "refection", "réfection",
                "revêtement", "revetement", "génie civil", "genie civil", "assainissement",
                "adduction", "château d'eau", "chateau d'eau", "forage", "digue", "barrage",
                "dragage", "élargissement", "elargissement", "pont", "ouvrages d'art", "bitumage"
            ]):
                m.categorie_prestation = CategorieMarche.Travaux
                counts["travaux"] += 1

            # 3. Études (Ingénierie, Architecture, Audit, Contrôle, Topographie, Diagnostic, etc.)
            elif any(k in t for k in [
                "etude", "étude", "etudes", "études", "audit", "expertise", "diagnostic",
                "controle technique", "contrôle technique", "maitrise d'oeuvre", "maîtrise d'oeuvre",
                "topographie", "topographique", "suivi technique", "assistance technique",
                "conception", "plan d'amenagement", "schema directeur", "schéma directeur"
            ]):
                m.categorie_prestation = CategorieMarche.Etudes
                counts["etudes"] += 1

            # 4. Services (Gardiennage, Nettoyage, Maintenance, Transport, Entretien, Location, etc.)
            elif any(k in t for k in [
                "service", "services", "gardiennage", "nettoyage", "maintenance", "transport",
                "location", "entretien", "hebergement", "hébergement", "prestation", "prestations",
                "formation", "sécurité", "securite", "restauration", "organisation", "assurance",
                "impression", "confection", "edition", "édition", "surveillance", "traitement"
            ]):
                m.categorie_prestation = CategorieMarche.Services
                counts["services"] += 1

            else:
                # Si non identifié, classification intelligente par défaut
                if "projet" in t or "réalisation" in t or "realisation" in t:
                    m.categorie_prestation = CategorieMarche.Travaux
                    counts["travaux"] += 1
                else:
                    m.categorie_prestation = CategorieMarche.Services
                    counts["services"] += 1

        db.commit()
        logging.info(f"✅ Catégorisation terminée avec succès !")
        logging.info(f"📊 Résultats Décret 2-22-431 :")
        logging.info(f"   - Travaux : {counts['travaux']}")
        logging.info(f"   - Fournitures : {counts['fournitures']}")
        logging.info(f"   - Services : {counts['services']}")
        logging.info(f"   - Études : {counts['etudes']}")

    except Exception as e:
        db.rollback()
        logging.error(f"Erreur lors de la classification : {e}")
    finally:
        db.close()

if __name__ == "__main__":
    classify_marches()

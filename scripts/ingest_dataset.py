import glob
import os
import re
import requests
import time

API_URL = "http://127.0.0.1:8000/api/v1/ged/documents/upload"
STATUS_URL = "http://127.0.0.1:8000/api/v1/ged/documents/{}/status"

# Motif d'un préfixe généré par le backend (8 caractères hexadécimaux + "_")
# ex: "a1b2c3d4_" dans "a1b2c3d4_mon_fichier.zip"
PREFIXE_BACKEND = re.compile(r'^[0-9a-f]{8}_')

def ingest_all():
    tous_les_chemins = glob.glob("data/raw/*.*")

    # On ne garde que les vrais fichiers (pas les dossiers *_extracted)
    fichiers = [f for f in tous_les_chemins if os.path.isfile(f)]

    # On ignore les fichiers déjà préfixés par le backend : ce sont des
    # copies créées lors d'un run d'ingestion précédent, pas des données
    # sources. Les ré-uploader créerait une nouvelle copie dupliquée.
    fichiers_sources = [
        f for f in fichiers
        if not PREFIXE_BACKEND.match(os.path.basename(f))
    ]

    ignores = len(fichiers) - len(fichiers_sources)
    if ignores:
        print(f"({ignores} copie(s) déjà uploadée(s) ignorée(s) pour éviter les doublons)")

    if not fichiers_sources:
        print("Aucun fichier source trouvé dans data/raw/.")
        return

    print(f"{len(fichiers_sources)} fichier(s) trouvé(s) pour ingestion.")
    reussis = 0

    for file_path in fichiers_sources:
        filename = os.path.basename(file_path)
        print(f"\nTraitement de : {filename}")

        try:
            with open(file_path, "rb") as f:
                files_payload = {"file": (filename, f, "application/zip")}
                response = requests.post(API_URL, files=files_payload)

            if response.status_code == 200:
                data = response.json()
                doc_id = data.get("document_id")
                print(f"[OK] Upload réussi ! Document ID: {doc_id}")
                reussis += 1
            else:
                print(f"[ERROR] Erreur d'upload HTTP {response.status_code} : {response.text}")

        except Exception as e:
            print(f"[ERROR] Erreur système : {e}")

    print(f"\n=== Bilan Ingestion : {reussis} sur {len(fichiers_sources)} réussi(s) ===")

if __name__ == "__main__":
    ingest_all()
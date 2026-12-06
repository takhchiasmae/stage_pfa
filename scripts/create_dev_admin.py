import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.database import SessionLocal
from backend import models
from backend.routers.users import serialize
from backend.repository import MarcheRepository

def verify():
    db = SessionLocal()
    try:
        users = [serialize(u) for u in db.query(models.User).all()]
        print(f"Users found: {len(users)}")
        for u in users:
            print(f"User: id={u.id}, username={u.username}, email={u.email}, roles={u.roles}, active={u.is_active}")

        repo = MarcheRepository(db)
        kpis = repo.kpis()
        print(f"KPIs: total={kpis['total_appels_offres']}, volume={kpis['volume_financier_total_mad']}, delai={kpis['delai_moyen_execution_mois']}")

        categories = repo.by_category_month()
        print(f"Categories: {categories}")

        top_buyers = repo.top_buyers(limit=5)
        print(f"Top Buyers count: {len(top_buyers)}")
    finally:
        db.close()

if __name__ == "__main__":
    verify()


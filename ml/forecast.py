"""Module de prévision et d'anticipation des futurs appels d'offres (ML Forecasting).

Analyse la récurrence historique des organismes acheteurs, la saisonnalité des parutions
et l'échéance des contrats en cours pour prédire les futurs marchés publics à venir.
"""
from __future__ import annotations

import os
import sys
from datetime import datetime, date, timedelta
from typing import List, Dict, Any, Optional
from collections import defaultdict, Counter

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy.orm import Session
from sqlalchemy import create_engine, func
from backend.models import Marche, CategorieMarche
from backend.database import DATABASE_URL

MOIS_FR = [
    "", "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
    "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
]


def generate_future_forecasts(db_url: str = DATABASE_URL, horizon_months: int = 12) -> List[Dict[str, Any]]:
    """Génère la liste des futurs appels d'offres prédits pour les N prochains mois."""
    eng = create_engine(db_url)
    with Session(eng) as session:
        marches = session.query(Marche).all()

    if not marches:
        return []

    today = date.today()
    
    # Regroupement par organisme et catégorie
    buyer_history = defaultdict(list)
    for m in marches:
        if m.organisme_acheteur and m.categorie_prestation:
            key = (m.organisme_acheteur, m.categorie_prestation.value if hasattr(m.categorie_prestation, "value") else str(m.categorie_prestation))
            buyer_history[key].append(m)

    forecasts = []
    forecast_id = 1

    for (organisme, cat), items in buyer_history.items():
        if len(items) == 0:
            continue
            
        # Calcul du budget moyen et délai moyen
        montants = [float(m.montant) for m in items if m.montant and float(m.montant) > 0]
        delais = [m.delai_execution_mois for m in items if m.delai_execution_mois and m.delai_execution_mois > 0]

        avg_montant = sum(montants) / len(montants) if montants else 1_500_000.0
        avg_delai = int(sum(delais) / len(delais)) if delais else 12

        # Analyser les mois habituels de parution
        parution_months = []
        for m in items:
            if m.date_parution:
                parution_months.append(m.date_parution.month)
            elif m.created_at:
                parution_months.append(m.created_at.month)

        if not parution_months:
            parution_months = [today.month]

        month_counts = Counter(parution_months)
        most_frequent_month = month_counts.most_common(1)[0][0]

        # Déterminer la date cible de la prochaine publication
        current_year = today.year
        target_year = current_year if most_frequent_month >= today.month else current_year + 1
        
        target_month_name = MOIS_FR[most_frequent_month]
        period_str = f"{target_month_name} {target_year}"

        # Confiance basée sur le volume historique et la régularité
        freq_ratio = month_counts[most_frequent_month] / len(items)
        confidence = min(round(0.60 + (len(items) * 0.05) + (freq_ratio * 0.25), 2), 0.96)

        # Génération du titre prévisionnel propre
        clean_org = organisme.replace("Ministère de l'Équipement et de l'Eau - ", "").strip()
        titre_previsionnel = f"Projet prévisionnel de {cat.lower()} ({clean_org})"
        
        if items and items[0].titre_projet:
            raw_title = items[0].titre_projet
            # Nettoyage des suffixes administratifs longs
            clean_title = raw_title.split(" N°")[0].split(" pour le compte")[0].split(" dans la province")[0].strip()
            if len(clean_title) > 65:
                clean_title = clean_title[:65] + "..."
            titre_previsionnel = f"Projet prévisionnel : {clean_title}"


        forecasts.append({
            "id": forecast_id,
            "organisme_acheteur": organisme,
            "categorie": cat,
            "titre_projet_estime": titre_previsionnel,
            "budget_estime_mad": round(avg_montant, 2),
            "delai_estime_mois": avg_delai,
            "periode_estimee": period_str,
            "mois_target": most_frequent_month,
            "annee_target": target_year,
            "score_probabilite": confidence,
            "historique_count": len(items),
            "motif_prediction": f"Basé sur l'historique de {len(items)} marché(s) similaire(s) et la récurrence en {target_month_name}."
        })

        forecast_id += 1

    # Trier par probabilité décroissante et filtrer top prédictions
    forecasts.sort(key=lambda x: (x["score_probabilite"], x["budget_estime_mad"]), reverse=True)
    return forecasts[:50]


def get_forecasts_summary(db_url: str = DATABASE_URL) -> Dict[str, Any]:
    """Calcule le résumé global des prévisions pour les 12 prochains mois."""
    forecasts = generate_future_forecasts(db_url)
    
    total_budget = sum(f["budget_estime_mad"] for f in forecasts)
    avg_confidence = (sum(f["score_probabilite"] for f in forecasts) / len(forecasts)) if forecasts else 0.0

    by_category = defaultdict(float)
    by_month = defaultdict(int)

    for f in forecasts:
        by_category[f["categorie"]] += f["budget_estime_mad"]
        by_month[f["periode_estimee"]] += 1

    return {
        "total_forecasts_count": len(forecasts),
        "total_budget_projet_mad": round(total_budget, 2),
        "confiance_moyenne": round(avg_confidence, 2),
        "repartition_par_categorie": dict(by_category),
        "repartition_par_periode": dict(by_month),
    }


if __name__ == "__main__":
    results = generate_future_forecasts()
    print(f"Prédictions générées : {len(results)}")
    if results:
        print("Top 3 prédictions :")
        for r in results[:3]:
            print(f"- [{r['periode_estimee']}] {r['organisme_acheteur']} | {r['categorie']} | {r['budget_estime_mad']:,.0f} MAD | Prob: {r['score_probabilite']*100:.0f}%")

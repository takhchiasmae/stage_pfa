import pytest
from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)

def test_export_csv():
    response = client.get("/api/v1/ged/appels-offres/export?format=csv")
    assert response.status_code == 200
    assert response.headers["content-type"] == "text/csv; charset=utf-8"
    assert "numero_appel_offre" in response.text

def test_export_xlsx():
    response = client.get("/api/v1/ged/appels-offres/export?format=xlsx")
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

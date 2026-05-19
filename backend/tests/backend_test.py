import os
import pytest
import requests

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://dealer-hub-76.preview.emergentagent.com").rstrip("/")
API = f"{BASE}/api"

ADMIN_EMAIL = "admin@standauto.pt"
ADMIN_PASSWORD = "admin123"


# ---------- Fixtures ----------
@pytest.fixture(scope="module")
def s():
    return requests.Session()


@pytest.fixture(scope="module")
def admin(s):
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    return s


# ---------- Health ----------
def test_health():
    r = requests.get(f"{API}/")
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


# ---------- Public /api/cars (must hide cost_price) ----------
def test_list_cars_default():
    r = requests.get(f"{API}/cars")
    assert r.status_code == 200
    data = r.json()
    assert "items" in data and "total" in data
    assert data["total"] >= 12


def test_public_cars_strip_cost_price():
    r = requests.get(f"{API}/cars").json()
    for c in r["items"]:
        assert "cost_price" not in c, f"public listing leaked cost_price: {c}"
    if r["items"]:
        cid = r["items"][0]["id"]
        single = requests.get(f"{API}/cars/{cid}").json()
        assert "cost_price" not in single
        by_ids = requests.post(f"{API}/cars/by-ids", json={"ids": [cid]}).json()
        for c in by_ids:
            assert "cost_price" not in c


def test_list_cars_filters():
    r = requests.get(f"{API}/cars", params={"brand": "BMW", "fuel": "Diesel", "sort": "price_desc"})
    assert r.status_code == 200
    items = r.json()["items"]
    for c in items:
        assert c["brand"] == "BMW"
        assert c["fuel"] == "Diesel"
    prices = [c["price"] for c in items]
    assert prices == sorted(prices, reverse=True)


def test_list_cars_featured():
    r = requests.get(f"{API}/cars", params={"featured": "true"})
    assert r.status_code == 200
    for c in r.json()["items"]:
        assert c["featured"] is True


def test_brands_endpoint():
    r = requests.get(f"{API}/cars/brands")
    assert r.status_code == 200
    brands = r.json()
    assert "BMW" in brands and "Audi" in brands


def test_get_car_and_404():
    r = requests.get(f"{API}/cars")
    car_id = r.json()["items"][0]["id"]
    r2 = requests.get(f"{API}/cars/{car_id}")
    assert r2.status_code == 200 and r2.json()["id"] == car_id
    assert requests.get(f"{API}/cars/nonexistent-id").status_code == 404


def test_by_ids_preserves_order():
    items = requests.get(f"{API}/cars").json()["items"]
    ids = [items[2]["id"], items[0]["id"], items[1]["id"]]
    r2 = requests.post(f"{API}/cars/by-ids", json={"ids": ids})
    assert [c["id"] for c in r2.json()] == ids


# ---------- Auth ----------
def test_login_wrong_password():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpass"})
    assert r.status_code == 401


def test_admin_login_sets_cookies_and_me(admin):
    cookies = admin.cookies.get_dict()
    assert "access_token" in cookies
    r = admin.get(f"{API}/auth/me")
    assert r.status_code == 200
    me = r.json()
    assert me["email"] == ADMIN_EMAIL and me["role"] == "admin"


def test_admin_only_unauth():
    r = requests.post(f"{API}/cars", json={"brand": "X", "model": "Y", "year": 2020, "price": 1, "km": 0, "fuel": "Diesel", "transmission": "Manual", "body_type": "Citadino"})
    assert r.status_code == 401
    assert requests.get(f"{API}/admin/cars").status_code == 401
    assert requests.get(f"{API}/admin/stats").status_code == 401
    assert requests.get(f"{API}/car-requests").status_code == 401


# ---------- Admin cars (include cost_price) ----------
def test_admin_cars_includes_cost_price(admin):
    r = admin.get(f"{API}/admin/cars")
    assert r.status_code == 200
    items = r.json()
    assert isinstance(items, list) and len(items) > 0
    # At least one car should have cost_price after backfill
    has_cost = any("cost_price" in c for c in items)
    assert has_cost, "admin/cars must expose cost_price"


# ---------- Admin Car CRUD with new fields ----------
def test_admin_car_crud_with_new_fields_and_feature(admin):
    payload = {
        "brand": "TEST_Brand", "model": "TEST_Model", "year": 2023, "price": 20000, "km": 100,
        "fuel": "Gasolina", "transmission": "Manual", "body_type": "Citadino",
        "doors": 5, "power_hp": 100, "color": "Vermelho", "location": "Lisboa",
        "description": "TEST car", "images": [], "featured": False,
        "cost_price": 15000.0, "warranty_until": "2030-01-01T00:00:00+00:00",
    }
    r = admin.post(f"{API}/cars", json=payload)
    assert r.status_code == 200, r.text
    car = r.json()
    cid = car["id"]
    assert car["cost_price"] == 15000.0
    assert car["warranty_until"].startswith("2030-01-01")

    # Public single must NOT have cost_price
    pub = requests.get(f"{API}/cars/{cid}").json()
    assert "cost_price" not in pub

    # Admin single SHOULD have cost_price
    adm = admin.get(f"{API}/admin/cars/{cid}").json()
    assert adm.get("cost_price") == 15000.0

    # Mark as sold
    p = admin.patch(f"{API}/cars/{cid}", json={"sold": True, "sold_price": 22000, "sold_at": "2026-01-15T00:00:00+00:00"})
    assert p.status_code == 200
    j = p.json()
    assert j["sold"] is True and j["sold_price"] == 22000

    # Feature toggle
    f = admin.post(f"{API}/cars/{cid}/feature")
    assert f.status_code == 200 and f.json()["featured"] is True

    # Cleanup
    assert admin.delete(f"{API}/cars/{cid}").status_code == 200
    assert requests.get(f"{API}/cars/{cid}").status_code == 404


# ---------- Admin Stats ----------
def test_admin_stats_structure_and_realized_profit(admin):
    # Create a fresh car, mark as sold, and verify realized_profit increases by (sold_price - cost_price)
    before = admin.get(f"{API}/admin/stats").json()
    assert {"total_cars", "in_stock", "sold", "featured", "warranty_active",
            "invested", "listed_value", "realized_profit", "potential_profit",
            "avg_margin_pct", "by_brand", "by_fuel", "pending_requests"}.issubset(before.keys())
    assert isinstance(before["by_brand"], list) and isinstance(before["by_fuel"], list)

    payload = {
        "brand": "TEST_Stats", "model": "TEST_Profit", "year": 2024, "price": 30000, "km": 10,
        "fuel": "Gasolina", "transmission": "Manual", "body_type": "Berlina",
        "cost_price": 20000.0,
    }
    cid = admin.post(f"{API}/cars", json=payload).json()["id"]
    admin.patch(f"{API}/cars/{cid}", json={"sold": True, "sold_price": 26000})

    after = admin.get(f"{API}/admin/stats").json()
    delta = round(after["realized_profit"] - before["realized_profit"], 2)
    assert abs(delta - 6000.0) < 0.5, f"realized_profit delta expected ~6000, got {delta}"
    assert after["sold"] == before["sold"] + 1

    # Cleanup
    admin.delete(f"{API}/cars/{cid}")


# ---------- Car Requests ----------
def test_car_request_public_create_and_admin_manage(admin):
    payload = {
        "name": "TEST Cliente", "email": "test_client@example.com", "phone": "910000000",
        "brand": "BMW", "model": "X1", "year_min": 2018, "year_max": 2022,
        "price_max": 30000, "fuel": "Diesel", "transmission": "Automática",
        "body_type": "SUV", "km_max": 100000, "notes": "TEST pedido",
    }
    r = requests.post(f"{API}/car-requests", json=payload)
    assert r.status_code == 200, r.text
    req = r.json()
    assert req["status"] == "pending"
    rid = req["id"]

    # admin list
    lst = admin.get(f"{API}/car-requests").json()
    assert any(x["id"] == rid for x in lst)

    # status filter
    pending = admin.get(f"{API}/car-requests", params={"status": "pending"}).json()
    assert any(x["id"] == rid for x in pending)

    # patch status pending -> contacted -> found -> closed
    for new_status in ["contacted", "found", "closed"]:
        p = admin.patch(f"{API}/car-requests/{rid}", json={"status": new_status})
        assert p.status_code == 200
        assert p.json()["status"] == new_status

    # delete
    d = admin.delete(f"{API}/car-requests/{rid}")
    assert d.status_code == 200
    # confirm deleted (404 on patch)
    assert admin.patch(f"{API}/car-requests/{rid}", json={"status": "pending"}).status_code == 404


def test_car_request_create_validation():
    r = requests.post(f"{API}/car-requests", json={"name": "x", "email": "not-an-email"})
    assert r.status_code == 422


# ---------- Upload ----------
def test_upload_requires_auth():
    r = requests.post(f"{API}/upload", files={"file": ("a.png", b"\x89PNG\r\n\x1a\n", "image/png")})
    assert r.status_code == 401

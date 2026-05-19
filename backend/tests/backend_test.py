import os
import io
import pytest
import requests

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://dealer-hub-76.preview.emergentagent.com").rstrip("/")
API = f"{BASE}/api"

ADMIN_EMAIL = "admin@standauto.pt"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def s():
    return requests.Session()


@pytest.fixture(scope="module")
def admin(s):
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    return s


def test_health():
    r = requests.get(f"{API}/")
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


def test_list_cars_default():
    r = requests.get(f"{API}/cars")
    assert r.status_code == 200
    data = r.json()
    assert "items" in data and "total" in data
    assert data["total"] >= 12, f"expected >=12 seeded, got {data['total']}"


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
    assert isinstance(brands, list)
    assert "BMW" in brands and "Audi" in brands


def test_get_car_and_404():
    r = requests.get(f"{API}/cars")
    car_id = r.json()["items"][0]["id"]
    r2 = requests.get(f"{API}/cars/{car_id}")
    assert r2.status_code == 200
    assert r2.json()["id"] == car_id
    r3 = requests.get(f"{API}/cars/nonexistent-id")
    assert r3.status_code == 404


def test_by_ids_preserves_order():
    r = requests.get(f"{API}/cars").json()["items"]
    ids = [r[2]["id"], r[0]["id"], r[1]["id"]]
    r2 = requests.post(f"{API}/cars/by-ids", json={"ids": ids})
    assert r2.status_code == 200
    out = r2.json()
    assert [c["id"] for c in out] == ids


def test_login_wrong_password():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpass"})
    assert r.status_code == 401


def test_admin_login_sets_cookies_and_me(admin):
    # cookies should be set
    cookies = admin.cookies.get_dict()
    assert "access_token" in cookies
    r = admin.get(f"{API}/auth/me")
    assert r.status_code == 200
    me = r.json()
    assert me["email"] == ADMIN_EMAIL
    assert me["role"] == "admin"


def test_admin_only_unauth():
    r = requests.post(f"{API}/cars", json={"brand": "X", "model": "Y", "year": 2020, "price": 1, "km": 0, "fuel": "Diesel", "transmission": "Manual", "body_type": "Citadino"})
    assert r.status_code == 401


def test_admin_car_crud_and_feature(admin):
    payload = {"brand": "TEST_Brand", "model": "TEST_Model", "year": 2023, "price": 9999, "km": 100, "fuel": "Gasolina", "transmission": "Manual", "body_type": "Citadino", "doors": 5, "power_hp": 100, "color": "Vermelho", "location": "Lisboa", "description": "TEST car", "images": [], "featured": False}
    r = admin.post(f"{API}/cars", json=payload)
    assert r.status_code == 200, r.text
    car = r.json()
    cid = car["id"]
    assert car["brand"] == "TEST_Brand"

    # GET persistence
    g = requests.get(f"{API}/cars/{cid}")
    assert g.status_code == 200
    assert g.json()["model"] == "TEST_Model"

    # PATCH
    p = admin.patch(f"{API}/cars/{cid}", json={"price": 12345})
    assert p.status_code == 200
    assert p.json()["price"] == 12345

    # feature toggle
    f = admin.post(f"{API}/cars/{cid}/feature")
    assert f.status_code == 200
    assert f.json()["featured"] is True

    # DELETE
    d = admin.delete(f"{API}/cars/{cid}")
    assert d.status_code == 200
    assert requests.get(f"{API}/cars/{cid}").status_code == 404


def test_upload_requires_auth():
    r = requests.post(f"{API}/upload", files={"file": ("a.png", b"\x89PNG\r\n\x1a\n", "image/png")})
    assert r.status_code == 401


def test_upload_with_admin(admin):
    # minimal valid PNG bytes (1x1)
    png = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c63000100000005000100" "0d0a2db40000000049454e44ae426082")
    r = admin.post(f"{API}/upload", files={"file": ("a.png", png, "image/png")})
    assert r.status_code == 200, r.text
    assert "path" in r.json()

from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional

import bcrypt
import jwt
import requests
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, UploadFile, File, Query
from fastapi.responses import Response as FastResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

# ------------- Mongo -------------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# ------------- Storage -------------
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = os.environ.get("APP_NAME", "standauto")
_storage_key: Optional[str] = None

def init_storage():
    global _storage_key
    if _storage_key:
        return _storage_key
    if not EMERGENT_KEY:
        raise RuntimeError("EMERGENT_LLM_KEY not set")
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    _storage_key = resp.json()["storage_key"]
    return _storage_key

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120,
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str):
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60,
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# ------------- Auth utils -------------
JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ["JWT_SECRET"]

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(hours=12), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Não autenticado")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Token inválido")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Utilizador não encontrado")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado")
    return user

# ------------- Models -------------
class LoginInput(BaseModel):
    email: EmailStr
    password: str

class CarBase(BaseModel):
    brand: str
    model: str
    year: int
    price: float
    km: int
    fuel: str  # Gasolina, Diesel, Híbrido, Elétrico, GPL
    transmission: str  # Manual, Automática
    body_type: str  # Citadino, Berlina, SUV, Coupé, Carrinha, Monovolume
    doors: int = 5
    power_hp: int = 0
    color: str = ""
    location: str = "Lisboa"
    description: str = ""
    images: List[str] = []  # storage paths
    featured: bool = False
    # Internal/admin-only
    cost_price: float = 0.0          # quanto custou ao stand
    warranty_until: Optional[str] = None  # ISO date string, garantia ativa enquanto > now
    sold: bool = False
    sold_at: Optional[str] = None
    sold_price: Optional[float] = None

class CarCreate(CarBase):
    pass

class CarUpdate(BaseModel):
    brand: Optional[str] = None
    model: Optional[str] = None
    year: Optional[int] = None
    price: Optional[float] = None
    km: Optional[int] = None
    fuel: Optional[str] = None
    transmission: Optional[str] = None
    body_type: Optional[str] = None
    doors: Optional[int] = None
    power_hp: Optional[int] = None
    color: Optional[str] = None
    location: Optional[str] = None
    description: Optional[str] = None
    images: Optional[List[str]] = None
    featured: Optional[bool] = None
    cost_price: Optional[float] = None
    warranty_until: Optional[str] = None
    sold: Optional[bool] = None
    sold_at: Optional[str] = None
    sold_price: Optional[float] = None

class CarRequestCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str = ""
    brand: str = ""
    model: str = ""
    year_min: Optional[int] = None
    year_max: Optional[int] = None
    price_max: Optional[float] = None
    fuel: str = ""
    transmission: str = ""
    body_type: str = ""
    km_max: Optional[int] = None
    notes: str = ""

class Car(CarBase):
    id: str
    created_at: str

# ------------- App -------------
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ------------- Auth endpoints -------------
def _set_auth_cookies(response: Response, access: str, refresh: str):
    response.set_cookie("access_token", access, httponly=True, secure=True, samesite="none", max_age=43200, path="/")
    response.set_cookie("refresh_token", refresh, httponly=True, secure=True, samesite="none", max_age=604800, path="/")

@api_router.post("/auth/login")
async def login(data: LoginInput, response: Response, request: Request):
    email = data.email.lower()
    # brute force
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("count", 0) >= 5:
        locked_until = attempt.get("locked_until")
        if locked_until and datetime.fromisoformat(locked_until) > datetime.now(timezone.utc):
            raise HTTPException(status_code=429, detail="Demasiadas tentativas. Tente mais tarde.")
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        new_count = (attempt.get("count", 0) + 1) if attempt else 1
        locked_until = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat() if new_count >= 5 else None
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$set": {"identifier": identifier, "count": new_count, "locked_until": locked_until}},
            upsert=True,
        )
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    await db.login_attempts.delete_one({"identifier": identifier})
    access = create_access_token(user["id"], user["email"])
    refresh = create_refresh_token(user["id"])
    _set_auth_cookies(response, access, refresh)
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user.get("name"),
        "role": user.get("role"),
        "access_token": access,
    }

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"ok": True}

@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

# ------------- Cars endpoints -------------
ADMIN_ONLY_CAR_FIELDS = {"cost_price", "sold_price", "sold_at"}

def _strip_admin_fields(car: dict) -> dict:
    if not car:
        return car
    for k in ADMIN_ONLY_CAR_FIELDS:
        car.pop(k, None)
    return car

@api_router.get("/cars")
async def list_cars(
    brand: Optional[str] = None,
    model: Optional[str] = None,
    price_min: Optional[float] = None,
    price_max: Optional[float] = None,
    year_min: Optional[int] = None,
    year_max: Optional[int] = None,
    km_max: Optional[int] = None,
    fuel: Optional[str] = None,
    transmission: Optional[str] = None,
    body_type: Optional[str] = None,
    featured: Optional[bool] = None,
    q: Optional[str] = None,
    sort: str = "newest",  # newest, price_asc, price_desc, year_desc, km_asc
    skip: int = 0,
    limit: int = 24,
):
    query: dict = {}
    if brand:
        query["brand"] = brand
    if model:
        query["model"] = {"$regex": model, "$options": "i"}
    if fuel:
        query["fuel"] = fuel
    if transmission:
        query["transmission"] = transmission
    if body_type:
        query["body_type"] = body_type
    if featured is not None:
        query["featured"] = featured
    price_q = {}
    if price_min is not None:
        price_q["$gte"] = price_min
    if price_max is not None:
        price_q["$lte"] = price_max
    if price_q:
        query["price"] = price_q
    year_q = {}
    if year_min is not None:
        year_q["$gte"] = year_min
    if year_max is not None:
        year_q["$lte"] = year_max
    if year_q:
        query["year"] = year_q
    if km_max is not None:
        query["km"] = {"$lte": km_max}
    if q:
        query["$or"] = [
            {"brand": {"$regex": q, "$options": "i"}},
            {"model": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    sort_map = {
        "newest": [("created_at", -1)],
        "price_asc": [("price", 1)],
        "price_desc": [("price", -1)],
        "year_desc": [("year", -1)],
        "km_asc": [("km", 1)],
    }
    sort_order = sort_map.get(sort, [("created_at", -1)])
    total = await db.cars.count_documents(query)
    cursor = db.cars.find(query, {"_id": 0}).sort(sort_order).skip(skip).limit(limit)
    items = await cursor.to_list(length=limit)
    items = [_strip_admin_fields(c) for c in items]
    return {"items": items, "total": total}

@api_router.get("/cars/brands")
async def list_brands():
    brands = await db.cars.distinct("brand")
    return sorted(brands)

@api_router.post("/cars/by-ids")
async def cars_by_ids(payload: dict):
    ids = payload.get("ids", [])
    if not isinstance(ids, list):
        return []
    items = await db.cars.find({"id": {"$in": ids}}, {"_id": 0}).to_list(length=100)
    items = [_strip_admin_fields(c) for c in items]
    # preserve order
    by_id = {c["id"]: c for c in items}
    return [by_id[i] for i in ids if i in by_id]

@api_router.get("/cars/{car_id}")
async def get_car(car_id: str):
    car = await db.cars.find_one({"id": car_id}, {"_id": 0})
    if not car:
        raise HTTPException(status_code=404, detail="Carro não encontrado")
    return _strip_admin_fields(car)

@api_router.post("/cars")
async def create_car(data: CarCreate, _: dict = Depends(require_admin)):
    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.cars.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.patch("/cars/{car_id}")
async def update_car(car_id: str, data: CarUpdate, _: dict = Depends(require_admin)):
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="Sem alterações")
    result = await db.cars.update_one({"id": car_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Carro não encontrado")
    car = await db.cars.find_one({"id": car_id}, {"_id": 0})
    return car

@api_router.delete("/cars/{car_id}")
async def delete_car(car_id: str, _: dict = Depends(require_admin)):
    result = await db.cars.delete_one({"id": car_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Carro não encontrado")
    return {"ok": True}

@api_router.post("/cars/{car_id}/feature")
async def toggle_feature(car_id: str, _: dict = Depends(require_admin)):
    car = await db.cars.find_one({"id": car_id})
    if not car:
        raise HTTPException(status_code=404, detail="Carro não encontrado")
    new_val = not car.get("featured", False)
    await db.cars.update_one({"id": car_id}, {"$set": {"featured": new_val}})
    return {"featured": new_val}

# ------------- Admin: full cars (with cost_price), stats -------------
@api_router.get("/admin/cars")
async def admin_list_cars(_: dict = Depends(require_admin), limit: int = 500, q: Optional[str] = None):
    query: dict = {}
    if q:
        query["$or"] = [
            {"brand": {"$regex": q, "$options": "i"}},
            {"model": {"$regex": q, "$options": "i"}},
        ]
    items = await db.cars.find(query, {"_id": 0}).sort([("created_at", -1)]).limit(limit).to_list(length=limit)
    return items

@api_router.get("/admin/cars/{car_id}")
async def admin_get_car(car_id: str, _: dict = Depends(require_admin)):
    car = await db.cars.find_one({"id": car_id}, {"_id": 0})
    if not car:
        raise HTTPException(status_code=404, detail="Carro não encontrado")
    return car

@api_router.get("/admin/stats")
async def admin_stats(_: dict = Depends(require_admin)):
    now_iso = datetime.now(timezone.utc).isoformat()
    cars = await db.cars.find({}, {"_id": 0}).to_list(length=10000)
    total = len(cars)
    in_stock = [c for c in cars if not c.get("sold")]
    sold = [c for c in cars if c.get("sold")]
    invested = sum((c.get("cost_price") or 0) for c in cars)
    invested_stock = sum((c.get("cost_price") or 0) for c in in_stock)
    invested_sold = sum((c.get("cost_price") or 0) for c in sold)
    listed_value = sum((c.get("price") or 0) for c in in_stock)
    revenue = sum((c.get("sold_price") or c.get("price") or 0) for c in sold)
    realized_profit = revenue - invested_sold
    potential_profit = listed_value - invested_stock
    featured = sum(1 for c in cars if c.get("featured"))
    warranty_active = sum(1 for c in cars if c.get("warranty_until") and c["warranty_until"] > now_iso)
    # By brand
    by_brand: dict = {}
    for c in cars:
        b = c.get("brand", "?")
        by_brand.setdefault(b, {"brand": b, "count": 0, "value": 0})
        by_brand[b]["count"] += 1
        by_brand[b]["value"] += (c.get("price") or 0)
    by_brand_list = sorted(by_brand.values(), key=lambda x: x["count"], reverse=True)
    # By fuel
    by_fuel: dict = {}
    for c in cars:
        f = c.get("fuel", "?")
        by_fuel[f] = by_fuel.get(f, 0) + 1
    # requests
    pending_requests = await db.car_requests.count_documents({"status": "pending"})
    total_requests = await db.car_requests.count_documents({})
    avg_price = (sum(c.get("price", 0) for c in in_stock) / len(in_stock)) if in_stock else 0
    avg_margin_pct = ((potential_profit / invested_stock) * 100) if invested_stock else 0
    return {
        "total_cars": total,
        "in_stock": len(in_stock),
        "sold": len(sold),
        "featured": featured,
        "warranty_active": warranty_active,
        "invested": round(invested, 2),
        "invested_stock": round(invested_stock, 2),
        "invested_sold": round(invested_sold, 2),
        "listed_value": round(listed_value, 2),
        "revenue": round(revenue, 2),
        "realized_profit": round(realized_profit, 2),
        "potential_profit": round(potential_profit, 2),
        "avg_price": round(avg_price, 2),
        "avg_margin_pct": round(avg_margin_pct, 1),
        "by_brand": by_brand_list,
        "by_fuel": [{"fuel": k, "count": v} for k, v in sorted(by_fuel.items(), key=lambda x: -x[1])],
        "pending_requests": pending_requests,
        "total_requests": total_requests,
    }

# ------------- Car requests (Encontre o seu carro) -------------
@api_router.post("/car-requests")
async def create_car_request(data: CarRequestCreate):
    doc = data.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["status"] = "pending"  # pending, contacted, found, closed
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.car_requests.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/car-requests")
async def list_car_requests(_: dict = Depends(require_admin), status: Optional[str] = None):
    query = {}
    if status:
        query["status"] = status
    items = await db.car_requests.find(query, {"_id": 0}).sort([("created_at", -1)]).to_list(length=1000)
    return items

@api_router.patch("/car-requests/{req_id}")
async def update_car_request(req_id: str, payload: dict, _: dict = Depends(require_admin)):
    allowed = {k: v for k, v in payload.items() if k in {"status", "notes"} and v is not None}
    if not allowed:
        raise HTTPException(status_code=400, detail="Sem alterações")
    result = await db.car_requests.update_one({"id": req_id}, {"$set": allowed})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    item = await db.car_requests.find_one({"id": req_id}, {"_id": 0})
    return item

@api_router.delete("/car-requests/{req_id}")
async def delete_car_request(req_id: str, _: dict = Depends(require_admin)):
    result = await db.car_requests.delete_one({"id": req_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    return {"ok": True}

# ------------- Files endpoints -------------
ALLOWED_MIME = {"image/jpeg", "image/png", "image/webp", "image/gif"}

@api_router.post("/upload")
async def upload_image(file: UploadFile = File(...), user: dict = Depends(require_admin)):
    content_type = file.content_type or "application/octet-stream"
    if content_type not in ALLOWED_MIME:
        raise HTTPException(status_code=400, detail="Formato de imagem inválido")
    data = await file.read()
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Imagem demasiado grande (max 8MB)")
    ext = file.filename.rsplit(".", 1)[-1].lower() if file.filename and "." in file.filename else "jpg"
    path = f"{APP_NAME}/cars/{uuid.uuid4()}.{ext}"
    result = put_object(path, data, content_type)
    await db.files.insert_one({
        "id": str(uuid.uuid4()),
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": content_type,
        "size": result.get("size", len(data)),
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"path": result["path"]}

@api_router.get("/files/{path:path}")
async def serve_file(path: str):
    # Public read for car images
    try:
        data, content_type = get_object(path)
    except Exception:
        raise HTTPException(status_code=404, detail="Ficheiro não encontrado")
    return FastResponse(content=data, media_type=content_type, headers={"Cache-Control": "public, max-age=86400"})

# ------------- Health -------------
@api_router.get("/")
async def root():
    return {"name": "B2 Motors API", "status": "ok"}

# ------------- Seed -------------
SAMPLE_CARS = [
    {"brand": "BMW", "model": "Série 3 320d", "year": 2020, "price": 28900, "km": 65000, "fuel": "Diesel", "transmission": "Automática", "body_type": "Berlina", "doors": 4, "power_hp": 190, "color": "Preto", "location": "Lisboa", "description": "BMW Série 3 320d em excelente estado. Histórico de manutenção completo, único dono, não fumador.", "images": ["https://images.unsplash.com/photo-1600191763994-a5e80844476e?w=1200&q=80", "https://images.unsplash.com/photo-1611099711902-1228419f7113?w=1200&q=80"], "featured": True},
    {"brand": "Audi", "model": "A4 Avant 2.0 TDI", "year": 2019, "price": 24500, "km": 89000, "fuel": "Diesel", "transmission": "Manual", "body_type": "Carrinha", "doors": 5, "power_hp": 150, "color": "Cinzento", "location": "Porto", "description": "Audi A4 Avant ideal para família. Bagageira espaçosa, consumo reduzido.", "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=1200&q=80"], "featured": True},
    {"brand": "Mercedes-Benz", "model": "C 220 d", "year": 2021, "price": 35900, "km": 42000, "fuel": "Diesel", "transmission": "Automática", "body_type": "Berlina", "doors": 4, "power_hp": 194, "color": "Branco", "location": "Lisboa", "description": "Mercedes-Benz C 220 d AMG Line. Interior em pele, navegação, câmara traseira.", "images": ["https://images.unsplash.com/photo-1617531653332-bd46c24f2068?w=1200&q=80"], "featured": True},
    {"brand": "Volkswagen", "model": "Golf 1.6 TDI", "year": 2018, "price": 16900, "km": 120000, "fuel": "Diesel", "transmission": "Manual", "body_type": "Citadino", "doors": 5, "power_hp": 115, "color": "Azul", "location": "Coimbra", "description": "VW Golf VII fiável e económico. Pronto a entregar.", "images": ["https://images.unsplash.com/photo-1606220838315-056192d5e927?w=1200&q=80"], "featured": False},
    {"brand": "Ford", "model": "Focus 1.5 EcoBlue", "year": 2020, "price": 17500, "km": 78000, "fuel": "Diesel", "transmission": "Manual", "body_type": "Citadino", "doors": 5, "power_hp": 120, "color": "Vermelho", "location": "Braga", "description": "Ford Focus em ótimo estado, IUC reduzido.", "images": ["https://images.unsplash.com/photo-1600191763437-4262cefe23ab?w=1200&q=80"], "featured": False},
    {"brand": "Tesla", "model": "Model 3 Long Range", "year": 2022, "price": 42900, "km": 35000, "fuel": "Elétrico", "transmission": "Automática", "body_type": "Berlina", "doors": 4, "power_hp": 351, "color": "Branco", "location": "Lisboa", "description": "Tesla Model 3 LR com autonomia até 580km. Autopilot incluído.", "images": ["https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=1200&q=80"], "featured": True},
    {"brand": "Renault", "model": "Clio TCe 90", "year": 2021, "price": 13900, "km": 45000, "fuel": "Gasolina", "transmission": "Manual", "body_type": "Citadino", "doors": 5, "power_hp": 90, "color": "Cinzento", "location": "Aveiro", "description": "Renault Clio V geração, equipado com Apple CarPlay.", "images": ["https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=1200&q=80"], "featured": False},
    {"brand": "Peugeot", "model": "3008 GT Line", "year": 2019, "price": 22900, "km": 95000, "fuel": "Híbrido", "transmission": "Automática", "body_type": "SUV", "doors": 5, "power_hp": 180, "color": "Preto", "location": "Setúbal", "description": "Peugeot 3008 Híbrido Plug-in. SUV de família com tecnologia i-Cockpit.", "images": ["https://images.unsplash.com/photo-1542362567-b07e54358753?w=1200&q=80"], "featured": True},
    {"brand": "BMW", "model": "X3 xDrive20d", "year": 2020, "price": 38900, "km": 72000, "fuel": "Diesel", "transmission": "Automática", "body_type": "SUV", "doors": 5, "power_hp": 190, "color": "Azul", "location": "Porto", "description": "BMW X3 com tração 4x4, ideal para todas as condições.", "images": ["https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1200&q=80"], "featured": False},
    {"brand": "Volkswagen", "model": "T-Roc 1.0 TSI", "year": 2021, "price": 21500, "km": 38000, "fuel": "Gasolina", "transmission": "Manual", "body_type": "SUV", "doors": 5, "power_hp": 110, "color": "Laranja", "location": "Faro", "description": "VW T-Roc compacto e divertido de conduzir.", "images": ["https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1200&q=80"], "featured": False},
    {"brand": "Mercedes-Benz", "model": "A 180 d", "year": 2020, "price": 23500, "km": 68000, "fuel": "Diesel", "transmission": "Automática", "body_type": "Citadino", "doors": 5, "power_hp": 116, "color": "Cinzento", "location": "Lisboa", "description": "Mercedes Classe A com MBUX e ecrãs panorâmicos.", "images": ["https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=1200&q=80"], "featured": False},
    {"brand": "Audi", "model": "Q5 40 TDI quattro", "year": 2021, "price": 49900, "km": 55000, "fuel": "Diesel", "transmission": "Automática", "body_type": "SUV", "doors": 5, "power_hp": 204, "color": "Preto", "location": "Lisboa", "description": "Audi Q5 S line. Bancos em pele, suspensão pneumática.", "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=1200&q=80"], "featured": True},
]

@app.on_event("startup")
async def on_startup():
    # indexes
    try:
        await db.users.create_index("email", unique=True)
        await db.users.create_index("id", unique=True)
        await db.cars.create_index("id", unique=True)
        await db.cars.create_index("brand")
        await db.cars.create_index("featured")
        await db.cars.create_index("sold")
        await db.car_requests.create_index("status")
        await db.car_requests.create_index("created_at")
        await db.login_attempts.create_index("identifier")
    except Exception as e:
        logging.warning(f"Index creation issue: {e}")
    # admin seed
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@standauto.pt").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logging.info("Admin seeded")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
    # car seed
    count = await db.cars.count_documents({})
    if count == 0:
        for c in SAMPLE_CARS:
            doc = {
                **c,
                "id": str(uuid.uuid4()),
                "created_at": datetime.now(timezone.utc).isoformat(),
                "cost_price": round((c.get("price", 0) or 0) * 0.82, 2),
                "warranty_until": (datetime.now(timezone.utc) + timedelta(days=365)).isoformat(),
                "sold": False,
            }
            await db.cars.insert_one(doc)
        logging.info(f"Seeded {len(SAMPLE_CARS)} cars")
    # Backfill cost_price for cars missing it (legacy seeds)
    async for legacy in db.cars.find({"$or": [{"cost_price": {"$exists": False}}, {"cost_price": 0}]}, {"_id": 0, "id": 1, "price": 1}):
        await db.cars.update_one(
            {"id": legacy["id"]},
            {"$set": {
                "cost_price": round((legacy.get("price", 0) or 0) * 0.82, 2),
                "warranty_until": (datetime.now(timezone.utc) + timedelta(days=365)).isoformat(),
            }, "$setOnInsert": {}}
        )
    # storage
    try:
        init_storage()
        logging.info("Storage initialized")
    except Exception as e:
        logging.warning(f"Storage init failed: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

app.include_router(api_router)

# CORS - allow frontend with credentials. Same-origin via ingress works.
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

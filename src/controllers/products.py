from __future__ import annotations
import io
import os
import uuid
from pathlib import Path
from typing import Literal

import pymssql
from fastapi import APIRouter, File, Form, Header, HTTPException, Query, UploadFile
from PIL import Image

from db import getConnection
from .auth import Role, checkToken, requireRole

router = APIRouter(prefix="/api/products", tags=["products"])
IMG_DIR = Path("src/static/images")
IMG_DIR.mkdir(parents=True, exist_ok=True)

SELECT_SQL = """
    SELECT p.article, p.image, p.name, p.category_id, category.name AS category,
           p.price, p.description, p.producer_id, producer.name AS producer,
           p.supplier_id, supplier.name AS supplier, p.unit_id, units.value AS unit,
           p.amount, p.discount
    FROM products p
    JOIN units ON units.id = p.unit_id
    JOIN supplier ON supplier.id = p.supplier_id
    JOIN producer ON producer.id = p.producer_id
    JOIN category ON category.id = p.category_id
"""

@router.get("/lookups")
async def get_lookups(token: str = Header(None)):
    requireRole(token, [Role.Administrator.value, Role.Manager.value])
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        res = {}
        for key, sql in [
            ("categories", "SELECT id, name FROM category ORDER BY name"),
            ("producers", "SELECT id, name FROM producer ORDER BY name"),
            ("suppliers", "SELECT id, name FROM supplier ORDER BY name"),
            ("units", "SELECT id, value AS name FROM units ORDER BY value"),
        ]:
            cur.execute(sql)
            res[key] = cur.fetchall()
        return res
    finally:
        conn.close()

@router.get("/")
async def get_products(
    field: Literal["name", "price", "amount"] = Query("name"),
    order: Literal["asc", "desc"] = Query("asc"),
    token: str = Header(None)
):
    user = checkToken(token)
    if not user or user["role_id"] == Role.AuthUser.value:
        return getData("name", "asc")
    return getData(field, order)

@router.get("/{article}")
async def get_product(article: str, token: str = Header(None)):
    requireRole(token, [Role.Administrator.value])
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute(f"{SELECT_SQL} WHERE p.article = %s", (article,))
        row = cur.fetchone()
        if not row:
            raise HTTPException(404, "Товар не найден.")
        return row
    finally:
        conn.close()

@router.post("/", status_code=201)
async def create_product(
    article: str = Form(...), name: str = Form(...), category_id: int = Form(...),
    description: str = Form(""), producer_id: int = Form(...), supplier_id: int = Form(...),
    price: float = Form(...), unit_id: int = Form(...), amount: int = Form(...),
    discount: int = Form(0), image: UploadFile | None = File(None), token: str = Header(None)
):
    requireRole(token, [Role.Administrator.value])
    article, name, description = article.strip(), name.strip(), description.strip()
    if not article or len(article) > 50 or "/" in article:
        raise HTTPException(400, "Укажите артикул (до 50 символов, без '/').")
    validateProduct(name, description, price, amount, discount)

    newImg = await saveImage(image) if image and image.filename else None
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute("SELECT article FROM products WHERE article = %s", (article,))
        if cur.fetchone():
            deleteImage(newImg)
            raise HTTPException(400, "Товар с таким артикулом уже существует.")
        cur.execute("""
            INSERT INTO products (article, name, unit_id, price, supplier_id, producer_id,
                                  category_id, discount, amount, description, image)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (article, name, unit_id, round(price, 2), supplier_id, producer_id,
              category_id, discount, amount, description, newImg))
        conn.commit()
        return {"article": article, "image": newImg}
    except pymssql.IntegrityError:
        conn.rollback()
        deleteImage(newImg)
        raise HTTPException(400, "Проверьте выбранные справочники.")
    except HTTPException:
        raise
    except Exception:
        conn.rollback()
        deleteImage(newImg)
        raise
    finally:
        conn.close()

@router.put("/{article}")
async def update_product(
    article: str, name: str = Form(...), category_id: int = Form(...),
    description: str = Form(""), producer_id: int = Form(...), supplier_id: int = Form(...),
    price: float = Form(...), unit_id: int = Form(...), amount: int = Form(...),
    discount: int = Form(0), image: UploadFile | None = File(None), token: str = Header(None)
):
    requireRole(token, [Role.Administrator.value])
    name, description = name.strip(), description.strip()
    validateProduct(name, description, price, amount, discount)

    newImg = await saveImage(image) if image and image.filename else None
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute("SELECT image FROM products WHERE article = %s", (article,))
        old = cur.fetchone()
        if not old:
            deleteImage(newImg)
            raise HTTPException(404, "Товар не найден.")
        imgName = newImg if newImg else old["image"]
        cur.execute("""
            UPDATE products SET name=%s, unit_id=%s, price=%s, supplier_id=%s, producer_id=%s,
                category_id=%s, discount=%s, amount=%s, description=%s, image=%s
            WHERE article = %s
        """, (name, unit_id, round(price, 2), supplier_id, producer_id, category_id,
              discount, amount, description, imgName, article))
        conn.commit()
        if newImg:
            deleteImage(old["image"])
        return {"article": article, "image": imgName}
    except pymssql.IntegrityError:
        conn.rollback()
        deleteImage(newImg)
        raise HTTPException(400, "Проверьте выбранные справочники.")
    except HTTPException:
        raise
    except Exception:
        conn.rollback()
        deleteImage(newImg)
        raise
    finally:
        conn.close()

@router.delete("/{article}")
async def delete_product(article: str, token: str = Header(None)):
    requireRole(token, [Role.Administrator.value])
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute("SELECT image FROM products WHERE article = %s", (article,))
        row = cur.fetchone()
        if not row:
            raise HTTPException(404, "Товар не найден.")
        cur.execute("SELECT COUNT(*) AS cnt FROM order_items WHERE article = %s", (article,))
        if cur.fetchone()["cnt"] > 0:
            raise HTTPException(400, "Нельзя удалить товар: он присутствует в заказе.")
        cur.execute("DELETE FROM products WHERE article = %s", (article,))
        conn.commit()
        deleteImage(row["image"])
        return {"deleted": True}
    finally:
        conn.close()

def getData(field: str, order: str):
    col = {"name": "p.name", "price": "p.price", "amount": "p.amount"}[field]
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute(f"{SELECT_SQL} ORDER BY {col} {order.upper()}")
        return cur.fetchall()
    finally:
        conn.close()

def validateProduct(name: str, desc: str, price: float, amount: int, discount: int):
    if not name or len(name) > 50 or len(desc) > 100:
        raise HTTPException(400, "Наименование до 50 символов (обязательно), описание до 100.")
    if price < 0 or not (0 <= amount <= 255) or not (0 <= discount <= 100):
        raise HTTPException(400, "Цена >= 0, количество 0–255, скидка 0–100%.")

async def saveImage(file: UploadFile) -> str:
    ext = Path(file.filename or "").suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        raise HTTPException(400, "Загрузите изображение JPG, PNG, WEBP или GIF.")
    try:
        img = Image.open(io.BytesIO(await file.read()))
        img.load()
    except Exception:
        raise HTTPException(400, "Не удалось прочитать файл как изображение.")
    img.thumbnail((300, 200))
    if ext in {".jpg", ".jpeg"} and img.mode != "RGB":
        img = img.convert("RGB")
    fileName = f"{uuid.uuid4().hex}{ext}"
    img.save(IMG_DIR / fileName)
    return fileName

def deleteImage(name: str | None):
    if not name or os.path.basename(name) == "picture.png":
        return
    p = IMG_DIR / os.path.basename(name)
    if p.is_file():
        p.unlink()
from fastapi import APIRouter
from db import getConnection


router = APIRouter(prefix="/products", tags=["products"])

# Получить список всех продуктов
@router.get("/")
async def get_products():
    conn = getConnection()
    try:
        cursor = conn.cursor(as_dict=True)
        cursor.execute("select * from products")
        return cursor.fetchall()
    finally:
        conn.close()
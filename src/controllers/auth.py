from __future__ import annotations
from datetime import datetime, timedelta, timezone
from enum import Enum

from fastapi import APIRouter, HTTPException
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel

from db import getConnection

SECRET = "secret"

class Role(Enum):
    Administrator = 1
    Manager = 2
    AuthUser = 3

class LoginRequest(BaseModel):
    login: str
    password: str

class TokenRequest(BaseModel):
    token: str

class LoginResponse(BaseModel):
    surname: str
    name: str
    patronymic: str
    role: int
    token: str

router = APIRouter(prefix="/api/auth", tags=["auth"])
context = CryptContext(schemes=["bcrypt"], deprecated="auto")

@router.post("/", response_model=LoginResponse)
async def login(body: LoginRequest):
    return checkPass(body)

@router.post("/checktoken")
async def check_token(body: TokenRequest):
    return checkToken(body.token)

def checkPass(body: LoginRequest):
    conn = getConnection()
    try:
        cursor = conn.cursor(as_dict=True)
        cursor.execute(
            "SELECT login, pass, surname, name, patronymic, role_id FROM users WHERE login = %s",
            (body.login,)
        )
        user = cursor.fetchone()
        try:
            ok = bool(user) and context.verify(body.password, user["pass"])
        except Exception:
            ok = False
        if not ok:
            raise HTTPException(401, "Неверный логин или пароль.")
        return LoginResponse(
            surname=user["surname"] or "",
            name=user["name"] or "",
            patronymic=user["patronymic"] or "",
            role=user["role_id"],
            token=createToken(user["login"])
        )
    finally:
        conn.close()

def createToken(login: str):
    exp = datetime.now(timezone.utc) + timedelta(minutes=60)
    return jwt.encode({"sub": login, "exp": exp}, SECRET, algorithm="HS256")

from typing import Optional

def checkToken(token: Optional[str]):
    if not token:
        return None
    try:
        login = jwt.decode(token, SECRET, algorithms=["HS256"]).get("sub")
    except JWTError:
        return None
    if not login:
        return None
    conn = getConnection()
    try:
        cursor = conn.cursor(as_dict=True)
        cursor.execute("""
            SELECT users.id, users.login, users.surname, users.name,
                   users.patronymic, roles.name AS role_name, users.role_id
            FROM users
            JOIN roles ON users.role_id = roles.id
            WHERE users.login = %s
        """, (login,))
        return cursor.fetchone()
    finally:
        conn.close()

def requireRole(token: str | None, roles: list[int]):
    user = checkToken(token)
    if not user:
        raise HTTPException(401, "Сессия недействительна. Войдите заново.")
    if user["role_id"] not in roles:
        raise HTTPException(403, "Недостаточно прав для этого действия.")
    return user
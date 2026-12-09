import hashlib
import hmac
import secrets
import re
import time
from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from .db import engine, users, sessions

ASSISTANT = {"admin.dashboard.view","students.create","students.update","students.contact.update",
             "lectures.manage","reports.send","payments.manage","data.export","students.delete"}
ROOT = sorted(ASSISTANT | {"groups.manage","team.manage","data.backup.manage"})

def username(value):
    value = value.strip().lower()
    if not re.fullmatch(r"[\w.-]{3,32}", value):
        raise HTTPException(422, "اسم المستخدم غير صالح")
    return value

def encode(password):
    if not 8 <= len(password) <= 128:
        raise HTTPException(422, "كلمة المرور يجب أن تكون بين 8 و128 حرفاً")
    salt = secrets.token_hex(16)
    return salt + ":" + derive(password, salt)

def derive(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 600000).hex()

def verify(password, stored):
    if stored == "disabled":
        return False
    salt, expected = stored.split(":")
    return hmac.compare_digest(derive(password, salt), expected)

def token_key(token):
    return hashlib.sha256(token.encode()).hexdigest()

def connection():
    with engine.begin() as conn:
        yield conn

def current(request: Request, conn=Depends(connection)):
    cookie = request.cookies.get("tracker_session")
    if not cookie:
        raise HTTPException(401, "يرجى تسجيل الدخول")
    token = token_key(cookie)
    user = conn.execute(select(users).join(sessions).where(sessions.c.token == token,
                        sessions.c.expires > int(time.time()))).mappings().first()
    if not user:
        raise HTTPException(401, "يرجى تسجيل الدخول")
    return user

def require(permission):
    def check(user=Depends(current)):
        if permission not in (ROOT if user.role == "root" else user.permissions):
            raise HTTPException(403,"ليس لديك صلاحية")
        return user
    return check

def session_view(user):
    return dict(userId=user.id, displayName=user.name, role=user.role, permissions=ROOT if user.role == "root" else user.permissions)

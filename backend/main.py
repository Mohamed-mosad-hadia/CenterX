import os
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import IntegrityError
from .backup import api

app = FastAPI(title="Student Tracking System")

@app.middleware("http")
async def protect_requests(request:Request, call_next):
    if request.url.path.startswith("/api/"):
        if request.method not in ("GET","HEAD","OPTIONS") and request.headers.get("x-tracker-request") != "1":
            return JSONResponse({"detail":"طلب غير صالح"},status_code=403)
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        return response
    return await call_next(request)

@app.exception_handler(IntegrityError)
async def conflict(request, error):
    constraint = getattr(getattr(error.orig, "diag", None), "constraint_name", None)
    if constraint == "accounts_username_key" or "UNIQUE constraint failed: accounts.username" in str(error.orig):
        return JSONResponse({"detail":{"field":"username","message":"اسم المستخدم مستخدم بالفعل. اختر اسم مستخدم آخر."}},status_code=409)
    return JSONResponse({"detail":"اسم أو معرّف مكرر، أو سجل غير موجود"},status_code=409)

@app.get("/api/health")
def health():
    return {"status":"ok"}

app.include_router(api)
frontend = Path(__file__).resolve().parents[1] / "dist"
if os.getenv("VERCEL") != "1" and (frontend / "index.html").is_file():
    app.mount("/", StaticFiles(directory=frontend, html=True), name="frontend")


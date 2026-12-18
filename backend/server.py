from fastapi import FastAPI, APIRouter, Request, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from html import escape
import time
from db import create_store
from emailer import send_email, EMAIL_FROM_NAME
from clerk_auth import clerk_router, require_user as require_clerk_user
from local_auth import local_auth_router, verify_local_session_request
from fastapi import Depends
import requests
from starlette.concurrency import run_in_threadpool
from typing import List
import uuid
from datetime import datetime, timezone
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')
# Database store (PostgreSQL via DATABASE_URL or MongoDB via MONGO_URL)
store = create_store()
# Create the main app without a prefix
app = FastAPI()
# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")
# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
class StatusCheckCreate(BaseModel):
    client_name: str
# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}
@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    # Convert to dict and serialize datetime to ISO string
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    await store.insert_status_check(doc)
    return status_obj
@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await store.list_status_checks()
    
    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks
class InquiryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: str = Field(min_length=5, max_length=30)
    company: str = Field(default="", max_length=100)
    signageType: str = Field(default="", max_length=50)
    message: str = Field(min_length=1, max_length=3000)
_inquiry_hits: dict = {}
RATE_LIMIT = 3
RATE_WINDOW = 600
def _rate_limited(ip: str) -> bool:
    now = time.time()
    hits = [t for t in _inquiry_hits.get(ip, []) if now - t < RATE_WINDOW]
    if len(hits) >= RATE_LIMIT:
        _inquiry_hits[ip] = hits
        return True
    hits.append(now)
    _inquiry_hits[ip] = hits
    return False
def _action_links(i: dict) -> str:
    link = 'style="display:inline-block;margin:0 8px 8px 0;padding:10px 16px;border-radius:6px;background:#dc2626;color:#ffffff;text-decoration:none;font-size:14px"'
    phone = "".join(ch for ch in i["phone"] if ch.isdigit() or ch == "+")
    parts = [f'<a href="tel:{escape(phone)}" {link}>Call customer</a>',
             f'<a href="mailto:{escape(i["email"])}" {link}>Reply by email</a>']
    base = (os.environ.get("PUBLIC_SITE_URL") or "").strip().rstrip("/")
    if base.startswith("https://"):
        parts.insert(0, f'<a href="{escape(base)}/admin?inquiry={escape(i["id"])}" {link}>Reply on WhatsApp</a>')
    return f'<p style="margin:20px 12px 0">{"".join(parts)}</p>'
def _inquiry_html(i: dict) -> str:
    rows = [("Name", i["name"]), ("Email", i["email"]), ("Phone", i["phone"]),
            ("Company", i["company"] or "-"), ("Signage type", i["signageType"] or "-")]
    cells = "".join(
        f'<tr><td style="padding:6px 12px;color:#64748b;font-size:14px">{escape(k)}</td>'
        f'<td style="padding:6px 12px;font-size:14px;color:#0f172a">{escape(v)}</td></tr>' for k, v in rows)
    msg = escape(i["message"]).replace("\n", "<br>")
    return (
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
        '<td style="padding:24px;font-family:Arial,sans-serif;max-width:600px">'
        f'<h2 style="color:#dc2626;margin:0 0 16px">New website inquiry</h2>'
        f'<table role="presentation" cellpadding="0" cellspacing="0">{cells}</table>'
        f'<p style="margin:16px 12px 4px;color:#64748b;font-size:14px">Message</p>'
        f'<p style="margin:0 12px;font-size:14px;color:#0f172a">{msg}</p>'
        f'{_action_links(i)}'
        f'<p style="margin:24px 12px 0;font-size:12px;color:#94a3b8">Sent by the {escape(EMAIL_FROM_NAME)} website contact form.</p>'
        '</td></tr></table>')
@api_router.post("/inquiries")
async def create_inquiry(payload: InquiryCreate, request: Request):
    ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "unknown")).split(",")[0].strip()
    if _rate_limited(ip):
        raise HTTPException(429, "Too many inquiries. Please try again in a few minutes.")
    doc = payload.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["email_sent"] = False
    doc["status"] = "new"
    await store.insert_inquiry(dict(doc))
    try:
        await send_email(
            to=[os.environ["INQUIRY_NOTIFY_EMAIL"]],
            subject=f"New inquiry from {payload.name.replace(chr(10), ' ')[:60]}",
            html=_inquiry_html(doc),
            idempotency_key=f"inquiry-{doc['id']}")
        await store.mark_inquiry_email_sent(doc["id"], True)
        doc["email_sent"] = True
    except Exception as exc:
        logger.warning("Inquiry %s saved but email not sent: %s", doc["id"], exc)
    return {"id": doc["id"], "status": "received", "email_sent": doc["email_sent"]}
INQUIRY_STATUSES = ("new", "contacted", "closed")
_admin_ids: set = set()
def _clerk_enabled() -> bool:
    return bool(os.environ.get("CLERK_PUBLISHABLE_KEY") and os.environ.get("CLERK_SECRET_KEY"))
def _clerk_user_is_admin(user_id: str) -> bool:
    admins = {e.strip().lower() for e in os.environ.get("ADMIN_EMAIL", "").split(",") if e.strip()}
    r = requests.get(f"https://api.clerk.com/v1/users/{user_id}", timeout=10,
                     headers={"Authorization": f"Bearer {os.environ['CLERK_SECRET_KEY']}", "User-Agent": "emergent-app"})
    r.raise_for_status()
    return any(e["email_address"].lower() in admins and (e.get("verification") or {}).get("status") == "verified"
               for e in r.json()["email_addresses"])
async def require_admin(request: Request) -> dict:
    if not _clerk_enabled():
        return verify_local_session_request(request)
    user = require_clerk_user(request)
    uid = user["user_id"]
    if uid not in _admin_ids:
        if not await run_in_threadpool(_clerk_user_is_admin, uid):
            raise HTTPException(status_code=403, detail="Not allowed")
        _admin_ids.add(uid)
    return user
class InquiryStatusUpdate(BaseModel):
    status: str
@api_router.get("/admin/me")
async def admin_me(user: dict = Depends(require_admin)):
    return {"admin": True}
@api_router.get("/admin/inquiries")
async def list_inquiries(user: dict = Depends(require_admin)):
    return await store.list_inquiries()
@api_router.patch("/admin/inquiries/{inquiry_id}")
async def update_inquiry_status(inquiry_id: str, body: InquiryStatusUpdate, user: dict = Depends(require_admin)):
    if body.status not in INQUIRY_STATUSES:
        raise HTTPException(422, "Invalid status")
    if not await store.update_inquiry_status(inquiry_id, body.status):
        raise HTTPException(404, "Not found")
    return {"id": inquiry_id, "status": body.status}
# Include the router in the main app
app.include_router(api_router)
app.include_router(clerk_router)
app.include_router(local_auth_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
@app.on_event("startup")
async def startup_db_client():
    await store.init()
@app.on_event("shutdown")
async def shutdown_db_client():
    await store.close()
"""Local owner authentication using verified Gmail + registered phone + 6-digit Gmail SMTP OTP."""
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
from html import escape
import os
import secrets
import time
from fastapi import APIRouter, HTTPException, Request, Response
import jwt
from pydantic import BaseModel, EmailStr, Field
from emailer import EMAIL_FROM_NAME, is_gmail_smtp_configured, send_email

local_auth_router = APIRouter(prefix="/api/local-auth")

COOKIE_NAME = "ad_admin_session"
OTP_TTL_SECONDS = 300
OTP_MAX_ATTEMPTS = 5
OTP_RESEND_COOLDOWN_SECONDS = 30
OTP_RATE_WINDOW_SECONDS = 900
OTP_RATE_LIMIT = 5
SESSION_TTL_HOURS = 12

_FALLBACK_SECRET = secrets.token_hex(32)
_otp_store: dict[str, dict] = {}
_otp_rate_hits: dict[str, list[float]] = {}


def _auth_secret() -> str:
    return (os.environ.get("AUTH_SECRET") or "").strip() or _FALLBACK_SECRET


def _allowed_admin_emails() -> set[str]:
    raw = os.environ.get("ADMIN_EMAIL", "arresteddaylightsign@gmail.com")
    return {e.strip().lower() for e in raw.split(",") if e.strip()}


def _normalize_phone(phone: str) -> str:
    digits = "".join(ch for ch in (phone or "") if ch.isdigit())
    return digits[-10:] if len(digits) >= 10 else digits


def _allowed_admin_phones() -> set[str]:
    raw = os.environ.get("ADMIN_PHONE", "9825026811")
    return {_normalize_phone(p) for p in raw.split(",") if _normalize_phone(p)}


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _rate_limited(ip: str) -> bool:
    now = time.time()
    hits = [t for t in _otp_rate_hits.get(ip, []) if now - t < OTP_RATE_WINDOW_SECONDS]
    if len(hits) >= OTP_RATE_LIMIT:
        _otp_rate_hits[ip] = hits
        return True
    hits.append(now)
    _otp_rate_hits[ip] = hits
    return False


def _hash_otp(email: str, otp: str) -> str:
    payload = f"{email.strip().lower()}:{otp.strip()}".encode("utf-8")
    return hmac.new(_auth_secret().encode("utf-8"), payload, hashlib.sha256).hexdigest()


def _otp_email_html(otp: str, phone: str) -> str:
    return (
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
        '<td style="padding:24px;font-family:Arial,sans-serif;max-width:560px">'
        '<h2 style="color:#dc2626;margin:0 0 12px">Admin Dashboard Login OTP</h2>'
        '<p style="font-size:14px;color:#334155;margin:0 0 16px">'
        'Use the verification code below to sign in to your Arrested Daylight Inquiries Dashboard '
        f'(verified phone ending in <strong>{escape(phone[-4:])}</strong>):'
        '</p>'
        '<div style="display:inline-block;padding:14px 24px;border-radius:8px;'
        'background:#fef2f2;border:1px solid #fecaca;font-size:28px;font-weight:700;'
        f'letter-spacing:6px;color:#b91c1c;margin:0 0 18px">{escape(otp)}</div>'
        '<p style="font-size:13px;color:#64748b;margin:0">'
        f'This code expires in 5 minutes. Sent by {escape(EMAIL_FROM_NAME)} Admin Auth.'
        '</p>'
        '</td></tr></table>'
    )


def _issue_session_token(email: str, phone: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": email,
        "email": email,
        "phone": phone,
        "role": "admin",
        "provider": "local_otp",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=SESSION_TTL_HOURS)).timestamp()),
    }
    return jwt.encode(payload, _auth_secret(), algorithm="HS256")


def verify_local_session_request(request: Request) -> dict:
    auth = request.headers.get("authorization", "")
    token = auth[7:].strip() if auth.lower().startswith("bearer ") else request.cookies.get(COOKIE_NAME, "")
    if not token:
        raise HTTPException(status_code=401, detail="Not signed in")
    try:
        claims = jwt.decode(token, _auth_secret(), algorithms=["HS256"], leeway=5)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    email = (claims.get("email") or claims.get("sub") or "").strip().lower()
    if email not in _allowed_admin_emails():
        raise HTTPException(status_code=403, detail="Not allowed")
    return {"user_id": email, "email": email, "provider": "local_otp", "claims": claims}


class OtpRequestPayload(BaseModel):
    email: EmailStr
    phone: str = Field(min_length=10, max_length=20)


class OtpVerifyPayload(BaseModel):
    email: EmailStr
    phone: str = Field(min_length=10, max_length=20)
    otp: str = Field(min_length=6, max_length=6)


@local_auth_router.post("/request-otp")
async def request_owner_otp(payload: OtpRequestPayload, request: Request):
    email = payload.email.strip().lower()
    phone = _normalize_phone(payload.phone)
    if email not in _allowed_admin_emails() or phone not in _allowed_admin_phones():
        raise HTTPException(status_code=403, detail="Only the authorized owner email and phone are allowed.")
    if not is_gmail_smtp_configured():
        raise HTTPException(
            status_code=503,
            detail="Gmail SMTP App Password (GMAIL_APP_PASSWORD) is not configured in backend/.env yet.",
        )

    existing = _otp_store.get(email)
    now = time.time()
    if existing and (now - existing["sent_at"]) < OTP_RESEND_COOLDOWN_SECONDS:
        wait = int(OTP_RESEND_COOLDOWN_SECONDS - (now - existing["sent_at"])) + 1
        raise HTTPException(status_code=429, detail=f"Please wait {wait}s before requesting another OTP.")

    ip = _client_ip(request)
    if _rate_limited(ip):
        raise HTTPException(status_code=429, detail="Too many OTP requests. Please try again in a few minutes.")

    otp = f"{secrets.randbelow(1_000_000):06d}"
    _otp_store[email] = {
        "otp_hash": _hash_otp(email, otp),
        "phone": phone,
        "expires_at": now + OTP_TTL_SECONDS,
        "sent_at": now,
        "attempts": 0,
    }

    try:
        await send_email(
            to=[email],
            subject="Arrested Daylight Admin Login OTP",
            html=_otp_email_html(otp, phone),
        )
    except HTTPException:
        _otp_store.pop(email, None)
        raise

    return {
        "status": "sent",
        "email": email,
        "phone_last4": phone[-4:],
        "expires_in": OTP_TTL_SECONDS,
    }


@local_auth_router.post("/verify-otp")
async def verify_owner_otp(payload: OtpVerifyPayload, response: Response):
    email = payload.email.strip().lower()
    phone = _normalize_phone(payload.phone)
    otp = payload.otp.strip()
    if email not in _allowed_admin_emails() or phone not in _allowed_admin_phones():
        raise HTTPException(status_code=403, detail="Only the authorized owner email and phone are allowed.")

    record = _otp_store.get(email)
    if not record or record["phone"] != phone:
        raise HTTPException(status_code=400, detail="No active OTP found. Please request a new code.")
    if time.time() > record["expires_at"]:
        _otp_store.pop(email, None)
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new code.")

    record["attempts"] += 1
    if record["attempts"] > OTP_MAX_ATTEMPTS:
        _otp_store.pop(email, None)
        raise HTTPException(status_code=429, detail="Too many failed attempts. Please request a new code.")

    expected_hash = record["otp_hash"]
    actual_hash = _hash_otp(email, otp)
    if not hmac.compare_digest(expected_hash, actual_hash):
        remaining = OTP_MAX_ATTEMPTS - record["attempts"]
        raise HTTPException(status_code=401, detail=f"Invalid OTP code ({remaining} attempts left).")

    _otp_store.pop(email, None)
    token = _issue_session_token(email, phone)
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        max_age=SESSION_TTL_HOURS * 3600,
        path="/",
    )
    return {"authenticated": True, "email": email, "token": token}


@local_auth_router.get("/me")
async def local_auth_me(request: Request):
    user = verify_local_session_request(request)
    return {"authenticated": True, "admin": True, "email": user["email"]}


@local_auth_router.post("/logout")
async def local_auth_logout(response: Response):
    response.delete_cookie(key=COOKIE_NAME, path="/")
    return {"authenticated": False}

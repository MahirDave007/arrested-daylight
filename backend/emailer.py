import logging
import os
import smtplib
from email.message import EmailMessage
import httpx
from fastapi import HTTPException
from starlette.concurrency import run_in_threadpool
from email_guard import _assert_safe_email

logger = logging.getLogger(__name__)
EMAIL_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
EMAIL_FROM_NAME = "Arrested Daylight"
EMAIL_REPLY_TO = "arresteddaylightsign@gmail.com"
BILLING_CODES = ("insufficient_credits", "integration_disabled", "daily_limit_reached")


def _gmail_user() -> str:
    return (
        os.environ.get("GMAIL_SMTP_USER")
        or os.environ.get("ADMIN_EMAIL", "").split(",")[0]
        or EMAIL_REPLY_TO
    ).strip()


def _gmail_app_password() -> str:
    # Strip spaces in case Google's 16-char grouped format ("abcd efgh ijkl mnop") is pasted.
    return "".join((os.environ.get("GMAIL_APP_PASSWORD") or "").split())


def is_gmail_smtp_configured() -> bool:
    return bool(_gmail_user() and _gmail_app_password())


def _send_via_gmail_smtp(*, to: list[str], subject: str, html: str) -> str:
    user = _gmail_user()
    password = _gmail_app_password()
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = f"{EMAIL_FROM_NAME} <{user}>"
    msg["To"] = ", ".join(to)
    if EMAIL_REPLY_TO:
        msg["Reply-To"] = EMAIL_REPLY_TO
    msg.set_content("Please view this message in an HTML-capable email client.")
    msg.add_alternative(html, subtype="html")

    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=20) as smtp:
        smtp.login(user, password)
        smtp.send_message(msg)
    return msg["Message-ID"] or "gmail-smtp"


async def send_email(*, to: list[str], subject: str, html: str, idempotency_key: str | None = None) -> str:
    """Send one email; `html` comes from a server-side template (G4). Returns the provider id."""
    _assert_safe_email(subject, html)
    key = os.environ.get("EMERGENT_EMAIL_KEY")
    if not key:
        if is_gmail_smtp_configured():
            try:
                return await run_in_threadpool(_send_via_gmail_smtp, to=to, subject=subject, html=html)
            except smtplib.SMTPAuthenticationError as exc:
                logger.error("Gmail SMTP authentication failed: %s", exc)
                raise HTTPException(502, "Gmail SMTP authentication failed. Verify GMAIL_APP_PASSWORD.")
            except Exception as exc:
                logger.error("Gmail SMTP send failed: %s", exc)
                raise HTTPException(502, "Failed to send email via Gmail SMTP")
        raise HTTPException(503, "Email is not configured yet")

    payload = {"to": to, "subject": subject, "html": html, "from_name": EMAIL_FROM_NAME}
    if EMAIL_REPLY_TO:
        payload["contact_email"] = EMAIL_REPLY_TO
    if idempotency_key:
        payload["idempotency_key"] = idempotency_key
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{EMAIL_BASE.rstrip('/')}/api/v1/email/send",
            headers={"X-Email-Key": key},
            json=payload,
        )
    if resp.status_code == 202:
        return resp.json().get("id", "")
    try:
        err = resp.json()
    except ValueError:
        err = {}
    if err.get("code") in BILLING_CODES:
        logger.warning("Email paused: %s: %s", err.get("code"), err.get("message", ""))
        raise HTTPException(503, "Email is temporarily unavailable")
    if resp.status_code == 422:
        logger.warning("Email rejected: %s", err.get("error") or resp.text[:200])
        raise HTTPException(422, "This email could not be sent")
    if resp.status_code == 429:
        raise HTTPException(429, "Too many emails, try again in a few minutes")
    logger.error("Email send failed: %s %s", resp.status_code, resp.text[:200])
    raise HTTPException(502, "Failed to send email")

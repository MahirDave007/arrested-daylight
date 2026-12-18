"""Backend tests for POST /api/inquiries (Arrested Daylight)."""
import os
import uuid
import pytest
import requests
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://signage-solutions-5.preview.emergentagent.com").rstrip("/")
ENDPOINT = f"{BASE_URL}/api/inquiries"
def _unique_ip():
    # Use TEST-NET-1 (RFC 5737) and random to avoid colliding with other tests
    return f"192.0.2.{uuid.uuid4().int % 250 + 1}"
def _payload(**overrides):
    base = {
        "name": "TEST_Playwright Agent",
        "email": "delivered@resend.dev",
        "phone": "+91 99999 11111",
        "company": "TEST_Co",
        "signageType": "LED Signage",
        "message": "TEST_ Automated integration test — please ignore.",
    }
    base.update(overrides)
    return base
class TestInquiryCreate:
    def test_invalid_email_returns_422(self):
        ip = _unique_ip()
        r = requests.post(ENDPOINT, json=_payload(email="not-an-email"),
                          headers={"X-Forwarded-For": ip}, timeout=20)
        assert r.status_code == 422, r.text
    def test_missing_message_returns_422(self):
        ip = _unique_ip()
        body = _payload()
        body.pop("message")
        r = requests.post(ENDPOINT, json=body, headers={"X-Forwarded-For": ip}, timeout=20)
        assert r.status_code == 422, r.text
    def test_empty_message_returns_422(self):
        ip = _unique_ip()
        r = requests.post(ENDPOINT, json=_payload(message=""),
                          headers={"X-Forwarded-For": ip}, timeout=20)
        assert r.status_code == 422, r.text
    def test_rate_limit_returns_429(self):
        """3 successful posts allowed, 4th returns 429.
        Also asserts valid response shape on 1st call.
        Keeps total successful email sends to 3 to avoid spamming owner."""
        ip = _unique_ip()
        headers = {"X-Forwarded-For": ip}
        responses = []
        for i in range(4):
            r = requests.post(ENDPOINT, json=_payload(message=f"TEST_ rate {i}"),
                              headers=headers, timeout=40)
            responses.append(r)
        statuses = [r.status_code for r in responses]
        assert statuses[:3] == [200, 200, 200], statuses
        assert statuses[3] == 429, statuses
        # validate shape on first success
        data = responses[0].json()
        assert data["status"] == "received"
        assert isinstance(data["id"], str) and len(data["id"]) > 10
        assert data["email_sent"] is True
"""Admin inquiries API tests. Uses Clerk dev API to mint real session tokens."""
import os
import json
import time
import uuid
import urllib.request
import pytest
import requests
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://signage-solutions-5.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "arresteddaylightsign@gmail.com"
def _dev_secret():
    if os.environ.get("CLERK_SECRET_KEY"):
        return os.environ["CLERK_SECRET_KEY"]
    for path in ("/app/backend/.env",):
        if os.path.exists(path):
            for line in open(path):
                if line.startswith("CLERK_SECRET_KEY="):
                    return line.split("=", 1)[1].strip().strip('"')
    pytest.skip("CLERK_SECRET_KEY not set")
SK = _dev_secret()
def bapi(method, path, body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        "https://api.clerk.com/v1" + path, data=data, method=method,
        headers={"Authorization": "Bearer " + SK, "Content-Type": "application/json", "User-Agent": "emergent-test"})
    try:
        return json.load(urllib.request.urlopen(req))
    except urllib.error.HTTPError as e:
        return {"_error_status": e.code, "_body": e.read().decode("utf-8", "ignore")}
def _create_user_and_token(email):
    u = bapi("POST", "/users", {"email_address": [email], "password": "Test-pass-12345!", "skip_password_checks": True})
    if "_error_status" in u:
        # If email taken, find existing user
        if u["_error_status"] == 422:
            lst = bapi("GET", f"/users?email_address={email}")
            if isinstance(lst, list) and lst:
                u = lst[0]
            else:
                pytest.skip(f"Could not create or find user {email}: {u}")
        else:
            pytest.skip(f"Could not create user: {u}")
    uid = u["id"]
    s = bapi("POST", "/sessions", {"user_id": uid})
    tok = bapi("POST", f"/sessions/{s['id']}/tokens", {"expires_in_seconds": 600})["jwt"]
    return uid, tok
def _delete_user(uid):
    try:
        req = urllib.request.Request(f"https://api.clerk.com/v1/users/{uid}", method="DELETE",
            headers={"Authorization": "Bearer " + SK, "User-Agent": "emergent-test"})
        urllib.request.urlopen(req)
    except Exception:
        pass
@pytest.fixture(scope="module")
def admin_token():
    uid, tok = _create_user_and_token(ADMIN_EMAIL)
    yield tok
    _delete_user(uid)
@pytest.fixture(scope="module")
def nonadmin_token():
    email = f"test_nonadmin_{uuid.uuid4().hex[:8]}@example.com"
    uid, tok = _create_user_and_token(email)
    yield tok
    _delete_user(uid)
@pytest.fixture(scope="module")
def created_inquiry_ids():
    return []
class TestAdminAuth:
    def test_no_token_401(self):
        r = requests.get(f"{BASE_URL}/api/admin/me")
        assert r.status_code == 401
    def test_no_token_list_401(self):
        r = requests.get(f"{BASE_URL}/api/admin/inquiries")
        assert r.status_code == 401
    def test_nonadmin_403(self, nonadmin_token):
        r = requests.get(f"{BASE_URL}/api/admin/me", headers={"Authorization": f"Bearer {nonadmin_token}"})
        assert r.status_code == 403
    def test_nonadmin_list_403(self, nonadmin_token):
        r = requests.get(f"{BASE_URL}/api/admin/inquiries", headers={"Authorization": f"Bearer {nonadmin_token}"})
        assert r.status_code == 403
    def test_admin_me_200(self, admin_token):
        r = requests.get(f"{BASE_URL}/api/admin/me", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200, r.text
        assert r.json().get("admin") is True
    def test_admin_list_200(self, admin_token):
        r = requests.get(f"{BASE_URL}/api/admin/inquiries", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200
        assert isinstance(r.json(), list)
class TestInquiryStatus:
    def test_post_inquiry_appears_top(self, admin_token, created_inquiry_ids):
        unique_ip = f"203.0.113.{int(time.time()) % 250 + 1}"
        payload = {
            "name": f"TEST_admin_{uuid.uuid4().hex[:6]}",
            "email": "delivered@resend.dev",
            "phone": "+919999999999",
            "company": "TEST_co",
            "signageType": "LED",
            "message": "TEST admin inquiry message"
        }
        r = requests.post(f"{BASE_URL}/api/inquiries", json=payload, headers={"X-Forwarded-For": unique_ip})
        assert r.status_code == 200, r.text
        iid = r.json()["id"]
        created_inquiry_ids.append(iid)
        lst = requests.get(f"{BASE_URL}/api/admin/inquiries",
                           headers={"Authorization": f"Bearer {admin_token}"}).json()
        assert lst[0]["id"] == iid
        assert lst[0]["status"] == "new"
    def test_patch_valid_status_persists(self, admin_token, created_inquiry_ids):
        assert created_inquiry_ids, "need an inquiry from previous test"
        iid = created_inquiry_ids[0]
        r = requests.patch(f"{BASE_URL}/api/admin/inquiries/{iid}",
                           json={"status": "contacted"},
                           headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "contacted"
        lst = requests.get(f"{BASE_URL}/api/admin/inquiries",
                           headers={"Authorization": f"Bearer {admin_token}"}).json()
        match = next(i for i in lst if i["id"] == iid)
        assert match["status"] == "contacted"
    def test_patch_invalid_status_422(self, admin_token, created_inquiry_ids):
        iid = created_inquiry_ids[0]
        r = requests.patch(f"{BASE_URL}/api/admin/inquiries/{iid}",
                           json={"status": "bogus"},
                           headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 422, r.text
    def test_patch_unknown_id_404(self, admin_token):
        r = requests.patch(f"{BASE_URL}/api/admin/inquiries/does-not-exist-{uuid.uuid4().hex}",
                           json={"status": "closed"},
                           headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 404
    def test_patch_nonadmin_403(self, nonadmin_token, created_inquiry_ids):
        iid = created_inquiry_ids[0]
        r = requests.patch(f"{BASE_URL}/api/admin/inquiries/{iid}",
                           json={"status": "closed"},
                           headers={"Authorization": f"Bearer {nonadmin_token}"})
        assert r.status_code == 403
def test_cleanup_inquiries(created_inquiry_ids, admin_token):
    """Not a test of app behavior — deletes test inquiries from Mongo via a direct client."""
    if not created_inquiry_ids:
        return
    from motor.motor_asyncio import AsyncIOMotorClient
    import asyncio
    mongo_url = None
    for line in open("/app/backend/.env"):
        if line.startswith("MONGO_URL="):
            mongo_url = line.split("=", 1)[1].strip().strip('"')
        if line.startswith("DB_NAME="):
            db_name = line.split("=", 1)[1].strip().strip('"')
    if not mongo_url:
        return
    async def run():
        c = AsyncIOMotorClient(mongo_url)
        await c[db_name].inquiries.delete_many({"id": {"$in": created_inquiry_ids}})
        c.close()
    asyncio.get_event_loop().run_until_complete(run())
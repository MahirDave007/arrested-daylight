"""Database persistence layer supporting PostgreSQL (asyncpg) and MongoDB (motor)."""
from datetime import datetime, timezone
import os
from typing import Any, Dict, List, Optional


def _parse_dt(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str):
        dt = datetime.fromisoformat(value)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    return datetime.now(timezone.utc)


class PostgresStore:
    """Async PostgreSQL repository for status checks and inquiries."""

    def __init__(self, dsn: str):
        self._dsn = dsn
        self._pool = None

    async def init(self) -> None:
        if self._pool is not None:
            return
        import asyncpg

        self._pool = await asyncpg.create_pool(dsn=self._dsn, min_size=1, max_size=10)
        async with self._pool.acquire() as conn:
            await conn.execute(
                """
                CREATE TABLE IF NOT EXISTS status_checks (
                    id TEXT PRIMARY KEY,
                    client_name TEXT NOT NULL,
                    timestamp TIMESTAMPTZ NOT NULL
                );
                CREATE TABLE IF NOT EXISTS inquiries (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL,
                    phone TEXT NOT NULL,
                    company TEXT NOT NULL DEFAULT '',
                    signage_type TEXT NOT NULL DEFAULT '',
                    message TEXT NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL,
                    email_sent BOOLEAN NOT NULL DEFAULT FALSE,
                    status TEXT NOT NULL DEFAULT 'new'
                );
                CREATE INDEX IF NOT EXISTS idx_inquiries_created_at
                    ON inquiries (created_at DESC);
                """
            )

    async def _ensure_pool(self):
        if self._pool is None:
            await self.init()
        return self._pool

    async def close(self) -> None:
        if self._pool is not None:
            await self._pool.close()
            self._pool = None

    async def insert_status_check(self, doc: Dict[str, Any]) -> None:
        pool = await self._ensure_pool()
        async with pool.acquire() as conn:
            await conn.execute(
                "INSERT INTO status_checks (id, client_name, timestamp) VALUES ($1, $2, $3)",
                doc["id"],
                doc["client_name"],
                _parse_dt(doc["timestamp"]),
            )

    async def list_status_checks(self) -> List[Dict[str, Any]]:
        pool = await self._ensure_pool()
        async with pool.acquire() as conn:
            rows = await conn.fetch(
                "SELECT id, client_name, timestamp FROM status_checks ORDER BY timestamp DESC LIMIT 1000"
            )
        return [
            {"id": r["id"], "client_name": r["client_name"], "timestamp": r["timestamp"]}
            for r in rows
        ]

    async def insert_inquiry(self, doc: Dict[str, Any]) -> None:
        pool = await self._ensure_pool()
        async with pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO inquiries (
                    id, name, email, phone, company, signage_type,
                    message, created_at, email_sent, status
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                """,
                doc["id"],
                doc["name"],
                doc["email"],
                doc["phone"],
                doc.get("company", ""),
                doc.get("signageType", ""),
                doc["message"],
                _parse_dt(doc["created_at"]),
                bool(doc.get("email_sent", False)),
                doc.get("status", "new"),
            )

    async def mark_inquiry_email_sent(self, inquiry_id: str, email_sent: bool = True) -> None:
        pool = await self._ensure_pool()
        async with pool.acquire() as conn:
            await conn.execute(
                "UPDATE inquiries SET email_sent = $2 WHERE id = $1",
                inquiry_id,
                email_sent,
            )

    async def list_inquiries(self) -> List[Dict[str, Any]]:
        pool = await self._ensure_pool()
        async with pool.acquire() as conn:
            rows = await conn.fetch(
                """
                SELECT id, name, email, phone, company, signage_type,
                       message, created_at, email_sent, status
                FROM inquiries
                ORDER BY created_at DESC
                LIMIT 1000
                """
            )
        return [
            {
                "id": r["id"],
                "name": r["name"],
                "email": r["email"],
                "phone": r["phone"],
                "company": r["company"],
                "signageType": r["signage_type"],
                "message": r["message"],
                "created_at": r["created_at"].isoformat(),
                "email_sent": r["email_sent"],
                "status": r["status"] or "new",
            }
            for r in rows
        ]

    async def update_inquiry_status(self, inquiry_id: str, status: str) -> bool:
        pool = await self._ensure_pool()
        async with pool.acquire() as conn:
            result = await conn.execute(
                "UPDATE inquiries SET status = $2 WHERE id = $1",
                inquiry_id,
                status,
            )
        return result.endswith(" 1")


class MongoStore:
    """Async MongoDB repository fallback when MONGO_URL is used."""

    def __init__(self, mongo_url: str, db_name: str):
        from motor.motor_asyncio import AsyncIOMotorClient

        self._client = AsyncIOMotorClient(mongo_url)
        self._db = self._client[db_name]

    async def init(self) -> None:
        return None

    async def close(self) -> None:
        self._client.close()

    async def insert_status_check(self, doc: Dict[str, Any]) -> None:
        await self._db.status_checks.insert_one(dict(doc))

    async def list_status_checks(self) -> List[Dict[str, Any]]:
        return await self._db.status_checks.find({}, {"_id": 0}).to_list(1000)

    async def insert_inquiry(self, doc: Dict[str, Any]) -> None:
        await self._db.inquiries.insert_one(dict(doc))

    async def mark_inquiry_email_sent(self, inquiry_id: str, email_sent: bool = True) -> None:
        await self._db.inquiries.update_one(
            {"id": inquiry_id}, {"$set": {"email_sent": email_sent}}
        )

    async def list_inquiries(self) -> List[Dict[str, Any]]:
        items = await self._db.inquiries.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
        for item in items:
            item.setdefault("status", "new")
        return items

    async def update_inquiry_status(self, inquiry_id: str, status: str) -> bool:
        res = await self._db.inquiries.update_one(
            {"id": inquiry_id}, {"$set": {"status": status}}
        )
        return res.matched_count > 0


def create_store() -> PostgresStore | MongoStore:
    """Select PostgreSQL via DATABASE_URL when configured, otherwise MongoDB."""
    db_url = (os.environ.get("DATABASE_URL") or "").strip()
    if db_url:
        return PostgresStore(db_url)
    mongo_url = os.environ.get("MONGO_URL")
    db_name = os.environ.get("DB_NAME")
    if mongo_url and db_name:
        return MongoStore(mongo_url, db_name)
    raise RuntimeError(
        "Configure DATABASE_URL (PostgreSQL) or MONGO_URL and DB_NAME in backend/.env"
    )

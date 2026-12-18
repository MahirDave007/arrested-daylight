# Arrested Daylight

Website and inquiries management dashboard for **Arrested Daylight** (signage manufacturer in Paldi, Ahmedabad — LED, Acrylic, ACP, and Hoarding boards).

## Architecture

- **Frontend** (`frontend/`): React 19 + CRACO + Tailwind CSS + shadcn/ui
  - Public website (`/`) with Hero LED showcase, Number Odometer stats, scroll Text Decode headings, 3D Carousel Depth for Products & Featured Projects (real installation photos + 4s looping LED GIF), Google Reviews CTA, WhatsApp quick-chat button, and Request a Quote form with Button-to-Progress + Checkmark Draw confirmation.
  - Owner Inquiries Dashboard (`/admin` and `/sign-in`): protected by Gmail + registered phone 6-digit OTP login (via Gmail SMTP) or Clerk when configured.
- **Backend** (`backend/`): FastAPI + `asyncpg` (PostgreSQL, with optional MongoDB fallback via `MONGO_URL`)
- **Database**: PostgreSQL (`business_ad`, tables `inquiries` and `status_checks` created automatically on startup)

## Local Setup

### 1. Backend (`backend/`)

```powershell
cd backend
copy .env.example .env
# Edit .env with your PostgreSQL DATABASE_URL and GMAIL_APP_PASSWORD (16-char Google App Password)
uv venv .venv --python 3.12
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
.\.venv\Scripts\uvicorn.exe server:app --host 127.0.0.1 --port 8000
```

### 2. Frontend (`frontend/`)

```powershell
cd frontend
copy .env.example .env
npm install --legacy-peer-deps
npm start
```

Open `http://localhost:3000` for the website and `http://localhost:3000/admin` for the owner inquiries dashboard.

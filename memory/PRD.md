# Arrested Daylight - Signage Website
## Problem statement
Creative, vibrant website for Arrested Daylight, a signage manufacturer (LED, Acrylic, ACP, Hoarding) in Paldi, Ahmedabad. Sections: Home, About, Products, Projects, Reviews, Contact (+ inquiry form). Brand: logo-based red accents.
## Architecture
React (CRA) + FastAPI + MongoDB. Static content in `frontend/src/data/mock.js`.
- Public site `/`: Header, Hero, About, Products, Projects, Reviews, Contact, Footer, WhatsAppButton (no Clerk loaded).
- `POST /api/inquiries`: saves to `inquiries` (status new, email_sent) and emails owner (Emergent managed email; `emailer.py`, `email_guard.py`; recipient `INQUIRY_NOTIFY_EMAIL`). 3 per 10 min per IP.
- Owner dashboard `/admin` (`pages/AdminDashboard.jsx`): Emergent-managed Clerk, Google sign-in only (`/sign-in`, `/sign-up`). Admin = Clerk user with verified email in `ADMIN_EMAIL` (comma-separated). Routes: `GET /api/admin/me`, `GET /api/admin/inquiries`, `PATCH /api/admin/inquiries/{id}` (new|contacted|closed). Footer has "Owner login" link.
## Implemented
- Full site, stats (29+ yrs, 1000+ projects, 15+ team), logo + red branding, address removed from footer/contact
- Floating WhatsApp button (Dushyant +91 98250 26811)
- Google review button -> https://g.page/r/CdvH_F8Ib0HPEAI/review
- Inquiry form saves + emails (tests: iteration_1, iteration_2 passed)
- Private inquiries dashboard with date, contact, message, email-sent badge, editable status (iteration_2 passed)
## Backlog
- P1: Company font (user to upload .woff2/.woff/.ttf/.otf + name); not applied
- P1: Publish: Clerk test users don't carry to Live; owner must sign in with Google on the live site; ADMIN_EMAIL copied on first publish
- P2: Add more admin emails (ADMIN_EMAIL, comma-separated); Google Maps embed; testimonials
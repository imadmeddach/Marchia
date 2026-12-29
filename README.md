# Marchia

Multi-source Moroccan public procurement aggregator & intelligence OS (PMMP AO/BDC, major Moroccan public establishments/EEPs, utilities, and multilateral donors).

## Live Services
- **Web App:** https://marchia-web.aiberg-startup.workers.dev
- **API Worker:** https://marchia-api.aiberg-startup.workers.dev

## Stack
- **Ingestion & Normalization (`src/connectors/`, `src/core/`, `src/workers/`):** Python (`httpx`, `beautifulsoup4`, `lxml`) + GitHub Actions hourly cron
- **Database (`src/db/`):** Neon PostgreSQL (`pg_trgm`, `unaccent`, `pgcrypto`)
- **Edge API (`src/api/`):** Cloudflare Workers + Hono + Workers AI (`@neondatabase/serverless`)
- **Frontend (`src/ui/`):** React + Vite + Tailwind CSS + Workers Static Assets (`FR` / `العربية` RTL)

## Local Setup
1. Copy `.env.example` to `.env` and configure `DATABASE_URL` (and Cloudflare / Neon Auth variables).
2. Python ingestion & tests:
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\pip install -r requirements.txt
   .\.venv\Scripts\python -m pytest -v
   ```
3. API & UI dev servers:
   ```powershell
   cd src/api; npm install; npm run typecheck
   cd ../ui; npm install; npm run build
   ```

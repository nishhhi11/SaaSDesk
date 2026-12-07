# SaaSDesk – Customer Support Ticketing System

Modular full-stack structure for Case Study No. 136:

- `frontend/` — Next.js 16 + React 19 + TypeScript + Tailwind CSS application (`app/`, `components/`, `lib/`, `public/`, `types/`)
- `backend/` — Server-side services, Supabase clients, and validation schemas (`services/`, `validations/`, `supabase/`, `types/`)
- `database/` — PostgreSQL migrations (`migrations/`) and seed data (`seed.sql`)
- `automation/` — n8n workflow definitions (`workflows/`)
- `Documentation/` — Academic case study deliverables (SRS, UML, Project Plan, Feasibility, Test Plan, Risk Register) and `Evidence/`

## Running the Frontend Locally

```bash
cd frontend
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

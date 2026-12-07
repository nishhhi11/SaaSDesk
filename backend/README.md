# SaaSDesk Backend Architecture

Server-side logic separated from frontend React components:

- `services/` — Domain business logic (`tickets`, `sla`, `kb`, `reports`, `customers`, `users`, `n8n`)
- `validations/` — Input validation schemas for API payloads
- `supabase/` — Supabase server, middleware, and service-role clients
- `types/` — PostgreSQL & API DTO TypeScript definitions

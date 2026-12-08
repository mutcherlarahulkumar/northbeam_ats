# Northbeam ATS

Data layer and a thin application over Northbeam Partners' applicant tracking system export: a Bronze / Silver / Gold model in Postgres, one metric layer, an Express API and a React frontend.

> Work in progress. Architecture and conventions for contributors (human or agent) are in [AGENTS.md](AGENTS.md).

## Stack

| Part | Tech |
|---|---|
| Database | PostgreSQL 16, SQL migrations via node-pg-migrate |
| Backend | Node 22, Express 5, TypeScript, zod, pg, pino, JWT (Bearer) |
| Frontend | Vite, React 19, TypeScript, React Query, React Router |
| Tests | Vitest, Supertest |

## Run locally

Prerequisites: Node 22+, Docker.

```bash
# 1. Database
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env
npm install
npm run migrate:up
npm run dev            # http://localhost:4000/api/health

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev            # http://localhost:5173
```

## Checks

```bash
cd backend  && npm run typecheck && npm test
cd frontend && npm run typecheck && npm run lint
```

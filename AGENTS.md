# AGENTS.md

Context for any coding agent working in this repository. Read it before changing code. If a request conflicts with a rule here, stop and ask.

## What this is

Data layer and a thin app over an applicant tracking system export (Northbeam Partners, synthetic data).
Postgres holds a Bronze / Silver / Gold medallion model plus a metric layer. An Express API reads it; a React app shows what the API returns.

## Repository layout

```
backend/    Express + TypeScript REST API, Postgres, SQL migrations
frontend/   Vite + React + TypeScript
docker-compose.yml   local Postgres 16
```

## Commands

```bash
docker compose up -d                      # Postgres on :5432
cd backend  && npm run migrate:up         # apply migrations
cd backend  && npm run dev                # API on :4000
cd backend  && npm run migrate:create -- <name>   # new SQL migration (0002_<name>.sql, ...)
cd backend  && npm run pipeline           # land data/raw in bronze, rebuild silver + gold, re-apply metrics.sql (safe to rerun)
cd backend  && npm run reconcile          # control totals vs the metric functions
cd backend  && npm run seed:users         # demo logins (DEMO_PASSWORD) + northbeam_api password from API_DATABASE_URL; run after the pipeline
cd backend  && npm test && npm run typecheck   # needs database northbeam_test, migrated
cd frontend && npm run dev                # app on :5173, proxies /api -> :4000
cd frontend && npm run typecheck && npm run lint
```

Run typecheck and tests for whichever side you touched before calling a task done.

## Backend architecture

```
backend/src/
  config/       env.ts — zod-validated environment. The only place process.env is read.
  db/           db.ts — pg pool, query(), withTransaction(), withUserContext()
    migrations/ 0001_*.sql, 0002_*.sql … — serial-numbered SQL migrations (node-pg-migrate)
  domain/       <feature>.domain.ts — the ONLY layer that runs SQL, apart from pipeline/
  pipeline/     batch jobs, not HTTP (load-bronze.ts, readers.ts, run.ts). May run SQL directly; never imported by the API.
  handler/      <feature>.handler.ts — business logic; calls domain, never SQL
  model/        <feature>.model.ts — zod schemas + inferred types for requests and responses
  routes/       <feature>.routes.ts — HTTP only: validate input, call handler, send response
  middleware/   auth (Bearer JWT), request logging, validation, error handling
  utils/        errors.ts (AppError and subclasses), logger.ts (pino), jwt.ts, small pure helpers
  app.ts        builds the express app (used by tests)
  server.ts     starts it
```

### Dependency direction (strict)

```
routes -> handler -> domain -> db
   \         \
    `---------`--> model (schemas/types, usable by any layer)
```

- routes never import domain or db. Handlers never import express. Domain never imports handler or routes.
- One file per feature per layer: `applications.routes.ts`, `applications.handler.ts`, `applications.domain.ts`, `applications.model.ts`.
- Validate every request with `validate({ body, query, params })` from `middleware/validate.middleware.ts`; read input from `res.locals.validated`, not `req.body`.
- Throw `AppError` subclasses from `utils/errors.ts`; the error middleware shapes the response. Never send SQL errors or stack traces to the client.
- ESM with `module: NodeNext`: relative imports end in `.js` (e.g. `import { query } from '../db/db.js'`).

### Database rules

- Parameterised queries only (`$1, $2 …`). Never build SQL with string interpolation of user input.
- Schema changes only through a new migration. Never edit a migration that has been committed; add a new one.
- Every migration has a working `-- Down Migration` section.
- Schemas: `bronze` (as landed), `silver` (cleaned), `gold` (star schema), `metrics` (metric definitions).

### Metrics — defined once

- Every metric (time to hire, stage conversion, offer acceptance rate, period-over-period, control totals) is defined in exactly one place: `backend/src/pipeline/sql/metrics.sql`, as functions in the `metrics` schema.
- `metrics.sql` is re-applied on every pipeline run (after Gold, same transaction), so it must stay re-runnable: `CREATE OR REPLACE FUNCTION`, and `metrics.catalog` refilled. Never define a metric in a migration, a handler or the frontend.
- Each metric function is `STABLE SECURITY INVOKER` and returns `(value numeric, display text)`: percentages as a fraction in `value`, the formatted string in `display`.
- Handlers call metric functions; they do no metric arithmetic. The frontend does none either.
- Rounding and display formatting are part of the metric definition, not the caller.

### Auth

- Stateless JWT (HS256) sent as `Authorization: Bearer <token>`. No cookies, no sessions.
- Protect routes with `requireAuth` from `middleware/auth.middleware.ts`; read the user from `res.locals.user` (`{ id, role }`).
- Sign and verify only through `utils/jwt.ts`; it pins the algorithm and validates the payload with zod.

### Logging

- Use the pino logger from `utils/logger.ts`, never `console.*` (the only exception is env.ts, which runs before the logger exists).
- Inside a request use `req.log` so lines carry the request id; outside a request use `logger`.
- Log objects, not string concatenation: `req.log.info({ reqId, count }, 'Loaded applications')`.
- Never log tokens, passwords or candidate personal data (names, emails, phones). The logger redacts the Authorization header, but do not rely on redaction for anything else.

### Access control

- The current user's id comes only from the verified JWT. Never from body, query, params or headers set by the client.
- Any query over Gold runs through `withUserContext(userId, ...)`, which sets `app.user_id` for row-level security.
- Hiring managers see only their own requisitions and the candidates against them; recruiters see the requisitions they own; admins see all.
- Every new endpoint over Gold gets a test proving a user cannot read another user's rows by editing the request.
- The API connects as `northbeam_api` (`API_DATABASE_URL`): no table ownership, `NOBYPASSRLS`, read-only on `gold`, `metrics` and `app.user_credentials`, nothing on `bronze` or `silver`. `pool` / `query` / `withUserContext` in `db.ts` use it by default.
- `ownerPool` (`DATABASE_URL`) bypasses row-level security. Only the pipeline, `seed:users` and tests may use it; never a request.
- Visibility lives in `gold.visible_requisition_sks()` and the policies in migration `0005_auth-and-rls.sql`, plus `gold.visible_staff_ids()` (migration `0006_staff-visibility.sql`) for the staff directory, since `gold.dim_user` has no RLS (login reads it). Do not filter by user in TypeScript instead of, or on top of, those.
- A profile or list the user may not see answers 404, the same as one that does not exist.
- Login is the one query outside a user context (nobody is signed in yet); it reads only `gold.dim_user` and `app.user_credentials`.

## Frontend architecture

```
frontend/src/
  api/          client.ts (the only fetch call; attaches the Bearer token)
                tokenStorage.ts (the only code that touches localStorage for the token)
                <resource>.api.ts (endpoints + react-query keys)
  types/        <resource>.types.ts — response shapes mirroring backend/src/model. No logic.
  components/<Name>/
                Name.tsx         markup only
                Name.styles.ts   styles only (typed CSSProperties objects, values from styles/theme.ts)
                Name.hooks.tsx   data fetching, state, derived UI state
                index.ts         re-export
  pages/<Name>/ same split as components; one folder per route
  app/          App.tsx, providers.tsx, router.tsx
  styles/       theme.ts (tokens), global.css (reset only)
```

- Components never call `fetch` or `apiRequest` directly — go through a hook, which uses an `api/*.api.ts` function.
- No inline style objects and no hooks logic inside `Name.tsx`; they go in `.styles.ts` and `.hooks.tsx`.
- No metric calculations in the frontend. Render the values the API returns (including its display strings).
- Import with the `@/` alias for anything outside the current folder.
- The access token lives in localStorage via `api/tokenStorage.ts`. Never render untrusted HTML (`dangerouslySetInnerHTML`), since an XSS bug could read the token.

## Data rules (from profiling the export)

- A person is identified by normalised phone number, not email or candidate_id.
- A candidate's stage is a history: build it from `stage_events`, never from `applications.current_stage`.
- Applications whose `req_id` is not in `requisitions.json` map to the Unknown requisition member and are excluded from metrics.
- Engineering offer salaries are stored ×100; normalise to INR in Silver. Department comes from the requisition, not the offer row.
- Offer decisions come from `status`; `decided_at` is filled in even for open offers.

## Git

- Small commits, one logical change each, Conventional Commit messages (`feat(backend): …`, `fix(frontend): …`, `chore: …`).
- No co-author or tool-attribution trailers in commits or PR descriptions.
- Never commit `.env` files or secrets.

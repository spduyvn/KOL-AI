# AI KOL Management

## Architecture
This MVP uses Next.js App Router for the internal admin UI and route handlers, Prisma for data access, PostgreSQL for persistence, and Docker Compose for local orchestration. Server components fetch directly from the service layer for dashboard and detail pages, while client forms submit to REST endpoints for validation and persistence.

## Folder Tree
```text
app/
  (admin)/
    dashboard/
    kols/
    contents/
  api/
components/
  contents/
  dashboard/
  kols/
  layout/
  ui/
lib/
prisma/
  migrations/
  seed.ts
docker/
hooks/
services/
types/
```

## Key Areas
- `app/(admin)/*`: dashboard, KOL list/detail/edit, and generated content management pages.
- `app/api/*`: REST handlers for KOLs, content, and reviews.
- `services/kols.ts`: domain logic for filtering, CRUD, archiving, and workflow logs.
- `prisma/schema.prisma`: normalized schema with enums and relations.
- `prisma/seed.ts`: demo dataset with 6 seeded AI KOLs and workflow content.

## Run
1. Copy `.env.example` to `.env`.
2. Run `docker compose up --build`.
3. Open `http://localhost:3000`.

The app container runs Prisma generate, applies migrations, and starts Next.js dev mode.
Seed data is optional and only runs when `RUN_DB_SEED=true`.

## Useful Commands
- `docker compose up --build`
- `docker compose exec app npm run prisma:migrate`
- `docker compose exec app npm run prisma:seed`
- `docker compose exec app npm run lint`

## Phase 2 TODO
- Add authentication and role-based access control.
- Replace the textarea-based knowledge source editor with dynamic field arrays and file upload ingestion.
- Add richer content analytics, audit trails, and reviewer assignment.
- Add source sync jobs, embeddings, and retrieval-backed knowledge management.
- Add tests, CI, and production deployment hardening.

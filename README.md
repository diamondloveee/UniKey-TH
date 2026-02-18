# UniKey TH MVP

Trust-first web app for Thai university requirements (TCAS-first) with transparent source metadata.

## Stack
- Next.js (App Router) + TypeScript
- Prisma ORM
- NextAuth (credentials login for admin)
- SQLite (dev), upgradeable to PostgreSQL in production

## MVP included
- Public Explore page: search/filter published programs
- Public Detail page: requirements + source list + trust metadata
- Public issue reporting endpoint/form
- Public match endpoint (single + bulk multi-program)
- Admin login page (`/login`) via NextAuth credentials
- Admin endpoints secured by session auth (Bearer `ADMIN_TOKEN` optional fallback)
- Admin dashboard metrics (verified ratio / outdated count / issue SLA)
- Admin console page for CRUD/publish/verify/import/logs/metrics
- CSV import with row-level errors and `slug` upsert
- UpdateLog creation on all admin write endpoints

## Data trust metadata
Each public program response includes:
- `verified`
- `lastCheckedAt`
- `outdated` (using `OUTDATED_THRESHOLD_DAYS`)

## Quick start
1. Install dependencies
```bash
npm install
```
2. Create env file
```bash
copy .env.example .env
```
3. Push schema
```bash
npm run db:push
```
4. Seed sample data (optional)
```bash
npm run db:seed
```
5. Start
```bash
npm run dev
```

## ENV
- `DATABASE_URL`
- `AUTH_SECRET`
- `ADMIN_EMAIL` (for bootstrap via seed/first login)
- `ADMIN_PASSWORD` (for bootstrap via seed/first login)
- `ADMIN_TOKEN` (optional fallback for script calls)
- `OUTDATED_THRESHOLD_DAYS`
- `ISSUE_SLA_DAYS`
- `MATCH_NEAR_THRESHOLD_PERCENT`

## API summary
### Public
- `GET /api/public/programs`
- `GET /api/public/programs/{slug}`
- `POST /api/public/issues`
- `POST /api/public/match`
- `POST /api/public/match/bulk`

### Admin (Session or Bearer fallback)
- `POST /api/admin/programs`
- `PUT /api/admin/programs/{id}`
- `PATCH /api/admin/programs/{id}/status`
- `PATCH /api/admin/programs/{id}/verify`
- `PUT /api/admin/programs/{id}/requirements`
- `PUT /api/admin/programs/{id}/sources`
- `POST /api/admin/import/csv`
- `GET /api/admin/logs`
- `GET /api/admin/metrics`

## CSV import
Use `import-template.csv` as starter template.
Rules:
- Upsert by `slug`
- Requirement kind must pass score registry for MINIMUM/SCORING rows
- Returns row-level validation errors

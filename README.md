# Start up houses

Mobile-first fix-and-flip site: deal calculator, sourced rehab costs, hard money lenders, real flip breakdowns, and markets & timing.

## Setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

Public pages work from `data/seed.json` and `data/markets.json` even before Postgres is configured.

When `DATABASE_URL` or `POSTGRES_URL` is set, the app creates tables from `db/schema.sql` and seeds the 46 sourced entries.

## Scripts

- `npm run dev` — local app
- `npm run build` — production build
- `npm run db:init` — apply schema only

## Admin API

Send `Authorization: Bearer $ADMIN_TOKEN` or `x-admin-token`.

- `GET /api/admin/queue`
- `POST /api/admin/approve`
- `GET /api/admin/stats`
- `GET /api/admin/searches`
- `GET /api/admin/sponsors`
- `POST /api/admin/sponsors`

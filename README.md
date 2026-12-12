# Stockroom – E-commerce Admin Dashboard

A full-stack admin dashboard for managing an online store's products, categories and stock. Built to demonstrate React REST API integration with TypeScript, Axios and Fetch.

**Stack:** React 18, TypeScript, Vite, Tailwind CSS, Axios, Fetch, React Router, Recharts · Node.js, Express, TypeScript, Prisma, zod · PostgreSQL · Docker Compose

## Features
- JWT admin login, light/dark theme
- Dashboard: inventory value, totals, low-stock list with quick restock, recent activity, charts
- Products: CRUD, image upload, search, category/availability filters, sorting, pagination, stock stepper
- Categories: CRUD with relationship protection (a category with products cannot be deleted)
- REST API with validation, consistent JSON, centralized errors, CORS and env-based config

## Project structure
```
ecommerce-admin/
  backend/            Express API, Prisma schema + migrations, seed script, Dockerfile
  frontend/           React app (services/ holds all API calls)
  postman/            Postman collection
  docker-compose.yml  PostgreSQL + backend (+ optional frontend)
  API_CONTRACT.md     Every endpoint, request and response
  HOW_IT_WORKS.md     Step-by-step explanation of the code
```

## Quick start
Requirements: Docker Desktop and Node.js 20+.

1. **Configure**
   ```bash
   cp .env.example .env
   ```
   Edit `.env`: set `POSTGRES_PASSWORD` (letters and digits only), `JWT_SECRET` (long random string), `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. **Start the database and API**
   ```bash
   docker compose up --build
   ```
   On start the backend applies migrations, seeds 6 categories, 24 products and the admin user (safe to repeat), then listens on http://localhost:4000. Check http://localhost:4000/api/health.
3. **Start the frontend**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
   Open http://localhost:5173 and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Optional: run the frontend in Docker too with `docker compose --profile frontend up --build` (served on http://localhost:5173).

## Environment variables
| Variable | Purpose |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Database credentials (required) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Token signing secret (required) and lifetime (default `8h`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by the seed (required) |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins (default `http://localhost:5173`) |
| `PUBLIC_URL` | Public API URL used to build image URLs (default `http://localhost:4000`) |
| `LOW_STOCK_THRESHOLD` | Stock level treated as "low" (default `10`) |
| `VITE_API_URL` (frontend) | API origin the browser calls (default `http://localhost:4000`) |

## Useful commands
```bash
docker compose down            # stop (data is kept in the pgdata volume)
docker compose down -v         # stop and delete all data
docker compose logs -f backend # follow API logs
```
Backend without Docker (database still in Docker): copy `backend/.env.example` to `backend/.env`, then `cd backend && npm install && npx prisma generate && npx prisma migrate deploy && npm run seed:dev && npm run dev`.

Changing the Prisma schema: edit `backend/prisma/schema.prisma`, then run `npx prisma migrate dev --name your_change` in `backend/` (needs the database running and `DATABASE_URL` pointing at `localhost`).

## API testing
Import `postman/Ecommerce-Admin.postman_collection.json` into Postman. Set `adminEmail` and `adminPassword` in the collection variables, run **Auth > Login (saves token)**, then run the folders in order. Attach an image file to **Upload image** before running that request. Full endpoint documentation is in [API_CONTRACT.md](API_CONTRACT.md).

## Troubleshooting
- **Port 5432 or 4000 already in use:** change `DB_PORT` or `BACKEND_PORT` in `.env`.
- **Browser shows a CORS or network error:** make sure `CORS_ORIGINS` contains the exact origin of the frontend, then restart the backend.
- **Database password changed but login to Postgres fails:** the volume keeps the old password. Run `docker compose down -v` once.
- **Images do not load after changing the API port:** update `PUBLIC_URL` to match.

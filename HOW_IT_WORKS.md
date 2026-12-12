# How it works

Read this in order. Each part is short and points to the file to open.

## 1. The big picture
```
Browser (React, :5173)  ──HTTP/JSON──▶  Express API (:4000)  ──Prisma──▶  PostgreSQL (:5432)
```
Three separate programs. The browser never talks to the database; it only calls the API. The API checks the request, talks to the database through Prisma, and answers in JSON.

## 2. How Docker Compose starts everything (`docker-compose.yml`)
1. `db` starts first (PostgreSQL image, data stored in the `pgdata` volume so it survives restarts).
2. Its **health check** (`pg_isready`) runs every 5 seconds until the database accepts connections.
3. `backend` has `depends_on: db: condition: service_healthy`, so it waits for that check to pass.
4. The backend image is built from `backend/Dockerfile`. When the container starts it runs three commands: `prisma migrate deploy` (create or update tables), `node dist/seed.js` (insert starter data), `node dist/server.js` (start the API).

Credentials live only in `.env`; Compose passes them to the containers as environment variables.

## 3. How the backend connects to PostgreSQL
Inside Compose, containers reach each other by service name. The backend's `DATABASE_URL` is
`postgresql://USER:PASSWORD@db:5432/DBNAME` — the host is `db`, not `localhost`. `backend/src/config/env.ts` reads and checks the variables at startup and refuses to start if one is missing.

## 4. How Prisma talks to the database
- `backend/prisma/schema.prisma` describes the tables (`User`, `Category`, `Product`) and the relation: each product has one category (`categoryId` is a foreign key; `onDelete: Restrict` blocks deleting a category that still has products).
- `prisma/migrations/` holds the SQL that creates those tables. `migrate deploy` runs any migration not yet applied.
- In code, `prisma.product.create({ data })` becomes an SQL `INSERT`; `prisma.product.findMany({ where, skip, take })` becomes a `SELECT` with filtering and paging. The generated client is typed, so mistakes show up in the editor.

## 5. How React calls the API
Components never call the network directly. The layers are:
```
Page / component  →  service function  →  Axios instance  →  API
(pages/Products)     (services/productService)   (lib/http.ts)
```
- **`lib/http.ts`** creates one Axios instance with the base URL. A *request interceptor* adds `Authorization: Bearer <token>` to every call. A *response interceptor* turns any failure into a single `ApiError` (status, code, message, field details), so every component handles errors the same way.
- **`services/*.ts`** are small functions such as `productService.create(input)`.
- **Pages** call services inside `useEffect` (loading data) or event handlers (saving, deleting), keep `loading` / `error` state, and show toasts.

## 6. Axios vs Fetch
Both send HTTP requests; the app uses Axios for almost everything and Fetch once (`services/dashboardService.ts`) so you can compare:

| | Axios | Fetch |
|---|---|---|
| JSON body | Pass an object; it is serialized for you | `JSON.stringify` it yourself |
| Response | `response.data` is already parsed | Call `await res.json()` |
| 4xx / 5xx | Rejects the promise automatically | Does **not** reject; you must check `res.ok` |
| Shared headers / token | Interceptors | Add to every call by hand |
| Cancel | `signal` option | `signal` option |

## 7. How TypeScript types match the API
`frontend/src/types/api.ts` mirrors the JSON the backend returns (for example `Product` has `price: number`, `category: { id, name }`). Services declare what they return, such as `http.get<{ data: Product[]; meta: PageMeta }>('/products')`, so a typo like `product.nmae` fails at build time. The backend converts Prisma's `Decimal` price to a number in `routes/products.ts` so the JSON really is a number. These types are listed in `API_CONTRACT.md`.

## 8. One request end to end: adding a product
1. **Form** (`components/ProductForm.tsx`): you press *Add product*. The form validates locally (name length, price > 0, whole-number stock, category chosen). Invalid → errors appear under the fields and no request is sent.
2. **Service**: `productService.create(input)` runs `http.post('/products', input)`.
3. **Axios** adds the token and sends `POST http://localhost:4000/api/products` with the JSON body. The browser first sends a CORS preflight, which `cors()` in `app.ts` allows for your origin.
4. **Express** (`app.ts`): `express.json()` parses the body → `requireAuth` verifies the JWT → the router in `routes/products.ts` handles `POST /`.
5. **Validation**: `productBody.parse(req.body)` (zod, `schemas.ts`). On failure it throws, and `middleware/error.ts` replies `400` with the field details.
6. **Business check**: the category must exist (else `422`).
7. **Prisma** runs the `INSERT` into PostgreSQL. A duplicate name triggers a unique-constraint error, which the error handler maps to `409 DUPLICATE`.
8. **Response**: `201` with `{ success: true, data: product }`.
9. **Back in React**: the promise resolves, the modal closes, a success toast appears, and the list is reloaded so the new product shows with correct server data. If it failed, the `ApiError` message is shown instead (or under the matching field).

Open your browser's Network tab, add a product, and click the `products` request: you will see each step above.

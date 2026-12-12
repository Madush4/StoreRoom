# API Contract

Base URL: `http://localhost:4000/api` (set by `PORT` / `PUBLIC_URL`; the frontend reads `VITE_API_URL`).

## Conventions

**Headers**

| Header | Value | Required |
|---|---|---|
| `Content-Type` | `application/json` (`multipart/form-data` for uploads) | On requests with a body |
| `Authorization` | `Bearer <JWT>` | Every endpoint except `GET /health` and `POST /auth/login` |

**Success envelope**
```json
{ "success": true, "data": <payload>, "meta": { } }
```
`meta` appears only on paginated or counted lists. `DELETE` returns `204` with no body.

**Error envelope**
```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed", "details": [ { "field": "price", "message": "Price must be greater than 0" } ] } }
```
`details` appears only for validation errors.

**Errors that can happen on any endpoint**

| Status | `code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Body, query or `:id` fails validation (`details` lists each field) |
| 400 | `INVALID_JSON` | Body is not valid JSON |
| 401 | `UNAUTHORIZED` | Missing, invalid or expired token (all protected endpoints) |
| 404 | `NOT_FOUND` | Unknown route, or record does not exist |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

## TypeScript interfaces

```ts
interface PageMeta { page: number; limit: number; total: number; totalPages: number }
interface AuthUser { id: number; email: string; name: string }
interface LoginResult { token: string; user: AuthUser }

interface Category {
  id: number; name: string; description: string | null;
  productCount: number; createdAt: string; updatedAt: string;
}
interface CategoryInput { name: string; description?: string | null }

interface Product {
  id: number; name: string; description: string | null; price: number; stock: number;
  imageUrl: string | null; categoryId: number; category: { id: number; name: string };
  createdAt: string; updatedAt: string;
}
interface ProductInput {
  name: string; description?: string | null; price: number; stock: number;
  categoryId: number; imageUrl?: string | null;
}
type StockChange = { quantity: number } | { delta: number };

interface DashboardStats {
  totalProducts: number; totalCategories: number; totalInventoryValue: number;
  lowStockThreshold: number; lowStockCount: number; outOfStockCount: number;
  lowStockProducts: Product[];
  recentActivity: { action: 'created' | 'updated'; at: string; product: Product }[];
  categoryBreakdown: { id: number; name: string; productCount: number; inventoryValue: number }[];
}
```

---

## Health

### `GET /health` (public)
Checks the API and database connection.

`200`
```json
{ "success": true, "data": { "status": "ok" } }
```
`500` `INTERNAL_ERROR` if the database is unreachable.

---

## Auth

### `POST /auth/login` (public)
Body: `{ "email": string (valid email), "password": string (required) }`

```json
{ "email": "admin@example.com", "password": "your-password" }
```
`200` — `data: LoginResult`
```json
{ "success": true, "data": { "token": "eyJhbGciOi...", "user": { "id": 1, "email": "admin@example.com", "name": "Store Admin" } } }
```
Errors: `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS` ("Incorrect email or password").

### `GET /auth/me`
Returns the signed-in user. `200` — `data: AuthUser`. Errors: `401 UNAUTHORIZED`.

---

## Categories

### `GET /categories`
Query: `search` (optional, case-insensitive match on name). Sorted by name. Not paginated.

`200` — `data: Category[]`, `meta: { "total": number }`
```json
{ "success": true, "data": [ { "id": 1, "name": "Electronics", "description": "Audio, wearables and everyday tech", "productCount": 5, "createdAt": "2026-12-12T08:00:00.000Z", "updatedAt": "2026-12-12T08:00:00.000Z" } ], "meta": { "total": 1 } }
```

### `POST /categories`
Body (`CategoryInput`): `name` string, 2–60 chars, trimmed, unique. `description` optional, up to 500 chars; empty string is stored as `null`.

`201` — `data: Category`. Errors: `400 VALIDATION_ERROR`, `409 DUPLICATE`.

### `PUT /categories/:id`
Path: `id` positive integer. Body: same as create.

`200` — `data: Category`. Errors: `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 DUPLICATE`.

### `DELETE /categories/:id`
`204` no body. Errors: `404 NOT_FOUND`, `409 CATEGORY_IN_USE` (message: "Cannot delete: N product(s) use this category").

---

## Products

### `GET /products`
Query parameters (all optional):

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | integer ≥ 1 | `1` | |
| `limit` | integer 1–100 | `10` | |
| `search` | string | – | Case-insensitive match on name or description |
| `categoryId` | integer | – | |
| `availability` | `in_stock` \| `low_stock` \| `out_of_stock` | – | `in_stock`: stock > 0. `low_stock`: 1 to `LOW_STOCK_THRESHOLD` (default 10). `out_of_stock`: 0 |
| `sortBy` | `name` \| `price` \| `stock` \| `createdAt` \| `updatedAt` | `updatedAt` | |
| `order` | `asc` \| `desc` | `desc` | |

`200` — `data: Product[]`, `meta: PageMeta`
```json
{ "success": true,
  "data": [ { "id": 3, "name": "Portable Bluetooth Speaker", "description": "Water-resistant speaker with 12-hour playtime.", "price": 59.99, "stock": 7, "imageUrl": null, "categoryId": 1, "category": { "id": 1, "name": "Electronics" }, "createdAt": "2026-12-12T08:00:00.000Z", "updatedAt": "2026-12-12T08:00:00.000Z" } ],
  "meta": { "page": 1, "limit": 10, "total": 24, "totalPages": 3 } }
```
Errors: `400 VALIDATION_ERROR` (e.g. `limit=500`).

### `GET /products/:id`
`200` — `data: Product`. Errors: `400 VALIDATION_ERROR` (non-numeric id), `404 NOT_FOUND`.

### `POST /products`
Body (`ProductInput`):

| Field | Rules |
|---|---|
| `name` | required, 2–120 chars, trimmed, unique |
| `description` | optional, up to 2000 chars; empty string → `null` |
| `price` | required, number > 0 and ≤ 9,999,999 (stored with 2 decimals) |
| `stock` | required, whole number 0–1,000,000 |
| `categoryId` | required, must reference an existing category |
| `imageUrl` | optional, up to 500 chars; empty string → `null`. Usually the `url` returned by `POST /uploads` |

```json
{ "name": "Ceramic Mug", "description": "350 ml stoneware mug.", "price": 14.5, "stock": 40, "categoryId": 2, "imageUrl": null }
```
`201` — `data: Product`. Errors: `400 VALIDATION_ERROR`, `409 DUPLICATE` (name already used), `422 CATEGORY_NOT_FOUND`.

### `PUT /products/:id`
Replaces the product using the same body and rules as create. If `description` or `imageUrl` is omitted it is left unchanged; send `null` or `""` to clear it.

`200` — `data: Product`. Errors: `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 DUPLICATE`, `422 CATEGORY_NOT_FOUND`.

### `PATCH /products/:id/stock`
Body: exactly one of `{ "quantity": integer ≥ 0 }` (set stock) or `{ "delta": integer }` (add or subtract).

```json
{ "delta": -3 }
```
`200` — `data: Product`. Errors: `400 VALIDATION_ERROR` (both or neither field sent), `404 NOT_FOUND`, `422 INSUFFICIENT_STOCK` (result would be below 0).

### `DELETE /products/:id`
`204` no body. Errors: `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

---

## Dashboard

### `GET /dashboard/stats`
`200` — `data: DashboardStats`
```json
{ "success": true, "data": {
  "totalProducts": 24, "totalCategories": 6, "totalInventoryValue": 24891.5,
  "lowStockThreshold": 10, "lowStockCount": 5, "outOfStockCount": 2,
  "lowStockProducts": [ /* up to 8 Product, lowest stock first (includes out of stock) */ ],
  "recentActivity": [ { "action": "updated", "at": "2026-12-12T08:30:00.000Z", "product": { /* Product */ } } ],
  "categoryBreakdown": [ { "id": 1, "name": "Electronics", "productCount": 5, "inventoryValue": 12000 } ]
} }
```
`recentActivity` holds the 8 most recently changed products. `categoryBreakdown` is sorted by `inventoryValue` descending.

---

## Uploads

### `POST /uploads`
`Content-Type: multipart/form-data` with one file in the field `image` (JPG, PNG, WEBP or GIF, max 3 MB).

`201`
```json
{ "success": true, "data": { "url": "http://localhost:4000/uploads/3f6c1a9e-....jpg", "filename": "3f6c1a9e-....jpg" } }
```
Errors: `400 NO_FILE`, `400 INVALID_FILE_TYPE`, `400 UPLOAD_ERROR` (file too large).

### `GET /uploads/:filename` (public, served at `http://localhost:4000/uploads/...`, outside `/api`)
Returns the image file.

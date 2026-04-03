# Finance Data Processing and Access Control Backend

A clean, well-structured REST API backend for a finance dashboard system — built with **Node.js**, **Express**, and a **JSON file store** (lowdb). Features JWT authentication, role-based access control, financial record management, and aggregated dashboard analytics.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture Overview](#architecture-overview)
- [Project Structure](#project-structure)
- [Roles and Permissions](#roles-and-permissions)
- [Setup and Running](#setup-and-running)
- [API Reference](#api-reference)
  - [Auth](#auth)
  - [Users](#users)
  - [Financial Records](#financial-records)
  - [Dashboard](#dashboard)
- [Design Decisions and Assumptions](#design-decisions-and-assumptions)
- [Error Handling](#error-handling)
- [Running Tests](#running-tests)

---

## Tech Stack

| Layer            | Choice              | Reason                                              |
|------------------|---------------------|-----------------------------------------------------|
| Runtime          | Node.js             | Familiar, async-friendly, great ecosystem           |
| Framework        | Express             | Minimal, composable, widely understood              |
| Database         | lowdb (JSON file)   | Zero native deps, no setup, fits the scope          |
| Auth             | JWT (jsonwebtoken)  | Stateless, portable, easy to test                   |
| Password hashing | bcryptjs            | Industry-standard, pure JS (no native bindings)     |
| Validation       | Zod                 | Schema-first, excellent error messages, TypeScript-ready |
| Unique IDs       | uuid v4             | Globally unique, no collisions                      |
| Logging          | morgan              | HTTP request logging in dev                         |

---

## Architecture Overview

```
Request
  │
  ├─► Route           (src/routes/)        — URL + method mapping
  │
  ├─► Middleware      (src/middleware/)
  │     ├─ validate   — Zod schema check on body/query
  │     ├─ authenticate — JWT verification, attaches req.user
  │     └─ authorize  — Permission matrix check by role
  │
  ├─► Controller      (src/controllers/)   — Thin: calls service, sends response
  │
  ├─► Service         (src/services/)      — Business logic, data access
  │
  └─► DB              (src/db/)            — lowdb JSON file adapter
```

The **permission matrix** in `src/config/constants.js` is the single source of truth for access control. Adding a new action requires only one line there — no scattered `if (role === ...)` checks.

---

## Project Structure

```
finance-backend/
├── data/
│   └── db.json                  ← Auto-created JSON database file
├── src/
│   ├── config/
│   │   └── constants.js         ← Roles, permission matrix, enums
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── recordController.js
│   │   └── userController.js
│   ├── db/
│   │   ├── index.js             ← DB adapter initialization
│   │   └── seed.js              ← Demo data seeder
│   ├── middleware/
│   │   ├── authenticate.js      ← JWT verification
│   │   ├── authorize.js         ← Role/permission check
│   │   ├── errorHandler.js      ← Global error handler
│   │   └── validate.js          ← Zod validation wrapper
│   ├── routes/
│   │   ├── auth.js
│   │   ├── dashboard.js
│   │   ├── records.js
│   │   └── users.js
│   ├── services/
│   │   ├── authService.js       ← Register, login, JWT issuance
│   │   ├── dashboardService.js  ← Aggregation and analytics logic
│   │   ├── recordService.js     ← Financial CRUD + filtering
│   │   └── userService.js       ← User management
│   ├── tests/
│   │   └── run.js               ← Integration test suite (39 tests)
│   ├── utils/
│   │   ├── response.js          ← Consistent response helpers
│   │   └── schemas.js           ← All Zod validation schemas
│   └── index.js                 ← App entry point
├── .env
├── package.json
└── README.md
```

---

## Roles and Permissions

| Action                    | Viewer | Analyst | Admin |
|---------------------------|:------:|:-------:|:-----:|
| View financial records    | ✅     | ✅      | ✅    |
| Create financial records  | ❌     | ✅      | ✅    |
| Update financial records  | ❌     | ❌      | ✅    |
| Delete financial records  | ❌     | ❌      | ✅    |
| View dashboard summary    | ✅     | ✅      | ✅    |
| View recent activity      | ✅     | ✅      | ✅    |
| Category breakdown        | ❌     | ✅      | ✅    |
| Trends (monthly/weekly)   | ❌     | ✅      | ✅    |
| Top categories            | ❌     | ✅      | ✅    |
| List / view users         | ❌     | ❌      | ✅    |
| Update user roles         | ❌     | ❌      | ✅    |
| Activate / deactivate     | ❌     | ❌      | ✅    |

---

## Setup and Running

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

The `.env` file is already included with sensible defaults:

```env
PORT=3000
JWT_SECRET=finance_super_secret_key_change_in_production
JWT_EXPIRES_IN=7d
NODE_ENV=development
DB_PATH=./data/db.json
```

> **Note:** Change `JWT_SECRET` before any real deployment.

### 3. Seed the database

```bash
npm run seed
```

This creates 4 demo users and 40 randomised financial records:

| Role     | Email                   | Password    |
|----------|-------------------------|-------------|
| admin    | admin@finance.dev       | password123 |
| analyst  | analyst@finance.dev     | password123 |
| viewer   | viewer@finance.dev      | password123 |
| inactive | inactive@finance.dev    | password123 |

### 4. Start the server

```bash
npm start
```

The server starts at `http://localhost:3000`.

- API overview: `GET /api`
- Health check: `GET /health`

---

## API Reference

All protected endpoints require the header:

```
Authorization: Bearer <token>
```

All responses follow this envelope:

```jsonc
// Success
{ "success": true, "message": "...", "data": { ... } }

// Error
{ "success": false, "message": "...", "errors": [ ... ] }  // errors only on 400
```

---

### Auth

#### `POST /api/auth/register`

Register a new user. Default role is `viewer`.

**Body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "securepass",
  "role": "viewer"
}
```

**Response `201`:**
```json
{
  "success": true,
  "message": "Account created successfully.",
  "data": {
    "user": {
      "id": "uuid",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "viewer",
      "status": "active",
      "created_at": "2025-01-01T00:00:00.000Z"
    }
  }
}
```

---

#### `POST /api/auth/login`

Authenticate and receive a JWT.

**Body:**
```json
{
  "email": "admin@finance.dev",
  "password": "password123"
}
```

**Response `200`:**
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "token": "<jwt>",
    "user": { "id": "...", "name": "Alice Admin", "role": "admin", ... }
  }
}
```

---

#### `GET /api/auth/me` 🔒

Returns the authenticated user's profile.

---

### Users

> All user routes require **admin** role.

#### `GET /api/users`

List all users. Password hashes are never returned.

#### `GET /api/users/:id`

Get a single user by ID.

#### `PATCH /api/users/:id/role`

Update a user's role. Admins cannot change their own role.

**Body:** `{ "role": "analyst" }`

Valid roles: `viewer`, `analyst`, `admin`

#### `PATCH /api/users/:id/status`

Activate or deactivate a user.

**Body:** `{ "status": "inactive" }`

Valid statuses: `active`, `inactive`

---

### Financial Records

#### `GET /api/records` 🔒 (all roles)

List records with filtering, sorting, and pagination.

**Query parameters:**

| Parameter  | Type   | Default    | Description                              |
|------------|--------|------------|------------------------------------------|
| type       | string | —          | Filter by `income` or `expense`          |
| category   | string | —          | Partial match on category name           |
| start_date | string | —          | Filter from date (YYYY-MM-DD)            |
| end_date   | string | —          | Filter until date (YYYY-MM-DD)           |
| sort_by    | string | `date`     | Sort field: `date`, `amount`, `created_at` |
| order      | string | `desc`     | `asc` or `desc`                          |
| page       | number | `1`        | Page number                              |
| limit      | number | `20`       | Records per page (max 100)               |

**Example:**
```
GET /api/records?type=expense&start_date=2025-01-01&sort_by=amount&order=desc&limit=10
```

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "items": [ { "id": "...", "amount": 1500.00, "type": "income", ... } ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 38,
      "total_pages": 2,
      "has_next": true,
      "has_prev": false
    }
  }
}
```

---

#### `GET /api/records/:id` 🔒 (all roles)

Get a single record by ID.

---

#### `POST /api/records` 🔒 (analyst, admin)

Create a new financial record.

**Body:**
```json
{
  "amount": 2500.00,
  "type": "income",
  "category": "Salary",
  "date": "2025-06-15",
  "notes": "Monthly salary payment"
}
```

| Field    | Type   | Required | Rules                             |
|----------|--------|----------|-----------------------------------|
| amount   | number | ✅       | Positive, max 2 decimal places    |
| type     | string | ✅       | `income` or `expense`             |
| category | string | ✅       | Non-empty string                  |
| date     | string | ✅       | YYYY-MM-DD format                 |
| notes    | string | ❌       | Max 500 characters                |

---

#### `PUT /api/records/:id` 🔒 (admin only)

Update an existing record. All fields are optional (partial update).

**Body:** Any subset of the fields from `POST /api/records`.

---

#### `DELETE /api/records/:id` 🔒 (admin only)

Soft-delete a record. The record is flagged `is_deleted: true` and excluded from all queries. Data is never physically removed.

---

### Dashboard

#### `GET /api/dashboard/summary` 🔒 (all roles)

High-level financial overview.

**Response `200`:**
```json
{
  "data": {
    "summary": {
      "total_income": 131373.24,
      "total_expenses": 30121.62,
      "net_balance": 101251.62,
      "total_records": 40
    }
  }
}
```

---

#### `GET /api/dashboard/recent` 🔒 (all roles)

Most recent transactions, ordered by date descending.

**Query:** `?limit=10` (default 10, max 50)

---

#### `GET /api/dashboard/categories` 🔒 (analyst, admin)

Income and expense totals grouped by category.

**Response `200`:**
```json
{
  "data": {
    "breakdown": [
      {
        "category": "Salary",
        "total_income": 45000.00,
        "total_expenses": 0,
        "net": 45000.00,
        "count": 5
      }
    ]
  }
}
```

---

#### `GET /api/dashboard/top-categories` 🔒 (analyst, admin)

Top N categories by total amount.

**Query:** `?type=expense&top=5`

| Parameter | Default   | Options            |
|-----------|-----------|--------------------|
| type      | `expense` | `income`, `expense`|
| top       | `5`       | max 20             |

---

#### `GET /api/dashboard/trends/monthly` 🔒 (analyst, admin)

Income and expense totals grouped by month.

**Query:** `?months=6` (default 6, max 24)

**Response `200`:**
```json
{
  "data": {
    "trends": [
      { "month": "2025-01", "income": 12000, "expenses": 4500, "net": 7500, "count": 8 },
      { "month": "2025-02", "income": 9800, "expenses": 3200, "net": 6600, "count": 6 }
    ],
    "period": "Last 6 months"
  }
}
```

---

#### `GET /api/dashboard/trends/weekly` 🔒 (analyst, admin)

Income and expense totals grouped by week.

**Query:** `?weeks=8` (default 8, max 52)

---

## Design Decisions and Assumptions

### Storage: lowdb (JSON file)

**Decision:** Used a JSON file store instead of a real database.

**Reasoning:** The assignment explicitly permits in-memory or simplified storage. lowdb gives us a real file-backed store with a simple query API — enough to demonstrate proper data modeling, service layer design, and query patterns (filtering, sorting, pagination) without requiring native DB drivers that complicate setup.

**Trade-off:** lowdb reads the entire file on every write and is not suitable for concurrent workloads or large datasets. For production, swap the `src/db/index.js` adapter for a Postgres/MySQL client — the service layer doesn't change.

---

### Soft Deletes

Records are never physically removed. The `DELETE` endpoint sets `is_deleted: true`. All list and get queries filter on `is_deleted: false`.

**Why:** Financial records benefit from an audit trail. Hard deletes make reconciliation impossible.

---

### Permission Matrix (single source of truth)

Access control is expressed as a declarative map in `src/config/constants.js`:

```js
const PERMISSIONS = {
  "records:create": ["admin", "analyst"],
  "records:delete": ["admin"],
  // ...
};
```

The `authorize(permission)` middleware reads from this map. Adding a new permission requires one entry here — not scattered `if/else` checks in controllers.

---

### JWT re-validation on every request

The `authenticate` middleware re-fetches the user from the DB on every request (not just trusting the token payload). This means:
- Deactivating a user takes effect immediately, even if their token hasn't expired.
- Role changes take effect immediately.

**Trade-off:** One extra DB read per request. Acceptable for this scale.

---

### Analyst can create records but not update/delete

The assignment left this open. The reasoning: an analyst generating new entries (e.g., logging an invoice) is a normal workflow, but allowing them to retroactively modify or erase records would compromise financial integrity. Only admins can mutate existing data.

---

### Registration accepts a `role` field

In a real system, public registration would default to `viewer` only, and role assignment would be admin-only via a separate endpoint. Here, the register endpoint accepts a role to simplify seeding and testing. In production, drop the `role` field from the public register endpoint and rely exclusively on `PATCH /users/:id/role`.

---

## Error Handling

All errors flow through the global error handler at `src/middleware/errorHandler.js`.

| HTTP Status | When                                              |
|-------------|---------------------------------------------------|
| 400         | Validation failure — includes field-level errors  |
| 401         | Missing token, expired token, wrong password      |
| 403         | Valid token but insufficient role/permission      |
| 404         | Resource not found                                |
| 409         | Conflict — e.g. duplicate email on register       |
| 500         | Unexpected server error                           |

**Validation error shape:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "amount", "message": "Amount must be positive" },
    { "field": "type",   "message": "Type must be one of: income, expense" }
  ]
}
```

---

## Running Tests

The test suite hits every major endpoint and verifies status codes, response shapes, access control enforcement, and edge cases (soft delete, validation, role guards).

Make sure the server is running and seeded first:

```bash
# Terminal 1
npm run seed
npm start

# Terminal 2
npm test
```

Expected output:

```
  PASS: Admin login 200
  PASS: Token issued
  PASS: Inactive user login -> 403
  ...
  PASS: Viewer top-categories -> 403
  ...
=====================================
  RESULTS: 39/39 passed, 0 failed
=====================================
```

---

## Quick-start curl Examples

```bash
# 1. Login
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@finance.dev","password":"password123"}' \
  | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

# 2. Dashboard summary
curl http://localhost:3000/api/dashboard/summary \
  -H "Authorization: Bearer $TOKEN"

# 3. Create a record
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":3500,"type":"income","category":"Freelance","date":"2025-06-20","notes":"Consulting project"}'

# 4. List records with filters
curl "http://localhost:3000/api/records?type=expense&sort_by=amount&order=desc&limit=5" \
  -H "Authorization: Bearer $TOKEN"

# 5. Monthly trends (last 6 months)
curl "http://localhost:3000/api/dashboard/trends/monthly?months=6" \
  -H "Authorization: Bearer $TOKEN"
```

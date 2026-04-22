# Expense Tracker

A minimal full-stack personal finance tool built with **Next.js 15 (App Router)**, **Neon (PostgreSQL)**, and **Drizzle ORM**.

---

## Live demo

> Add your Vercel URL here after deploying.

---

## Acceptance criteria — status

| # | Requirement | Status |
|---|---|---|
| 1 | Create expense: amount, category, description, date | ✅ |
| 2 | View list of expenses | ✅ |
| 3 | Filter by category | ✅ server-side |
| 4 | Sort by date, newest first | ✅ always applied |
| 5 | Total of currently visible expenses | ✅ updates with filter |

**Nice-to-have items completed:**
- Basic validation (positive amounts, required fields, max length) — both client and server
- Category summary view with per-category totals and percentage bars (toggle "By Category")
- Unit tests for all money utilities (10/10 passing)
- Loading skeletons, error states with retry, and submit spinner in the UI

---

## Quick start

**Requirements:** Node.js 18+

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env and set DATABASE_URL to your Neon connection string

# 3. Push schema to Neon (creates the expenses table and indexes)
npm run db:push

# 4. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with Turbopack |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm test` | Run unit tests (Vitest) |
| `npm run db:push` | Sync schema to DB (dev shortcut — no migration files) |
| `npm run db:generate` | Generate SQL migration files from schema |
| `npm run db:migrate` | Run generated migration files |
| `npm run db:studio` | Open Drizzle Studio (local DB GUI) |

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, TypeScript) |
| Database | Neon — serverless PostgreSQL |
| ORM | Drizzle ORM + drizzle-kit |
| Validation | Zod (server + client) |
| Data fetching | SWR |
| Styling | Tailwind CSS v3 |
| Tests | Vitest |

---

## Persistence choice

**Neon (serverless PostgreSQL)** was chosen for the following reasons:

- **Correctness for money:** PostgreSQL's `INTEGER` type gives exact integer arithmetic — critical when storing paise to avoid floating-point drift (see Money section below).
- **Idempotency enforcement:** A `UNIQUE` constraint on `idempotency_key` lets the database itself be the source of truth for duplicate detection — no application-layer locking needed.
- **Serverless-friendly:** Neon's HTTP driver (`@neondatabase/serverless`) works without a persistent connection pool, which is the right model for Next.js API routes running as serverless functions.
- **SQL is auditable:** Unlike document stores, relational queries for filtering and sorting are straightforward and the query plan is predictable as data grows.

Alternatives considered:
- **SQLite (local file):** Simple but not suitable for a deployed app with concurrent requests.
- **In-memory / JSON file:** Zero durability — fails the "unreliable networks, browser refreshes, retries" requirement immediately.
- **MongoDB:** Flexible schema isn't an advantage here; money correctness requires strict typing.

---

## Key design decisions

### 1. Money stored as integer paise

Amount is stored as `INTEGER` paise (₹1 = 100 paise) rather than `NUMERIC` or `FLOAT`.

**Why:** IEEE-754 floating-point makes `0.1 + 0.2 = 0.30000000000000004`. Storing as integers means every addition is exact. The API layer converts to/from rupees (`÷100`, `×100` with `Math.round`). This is the same approach used by Stripe, Razorpay, and most payment systems globally.

The `amountPaise` field name in API responses is intentionally explicit — a reviewer reading the JSON immediately knows the unit, which avoids the classic "is this rupees or paise?" ambiguity. User-facing display always shows `₹X.XX` formatted via `Intl.NumberFormat` with the `en-IN` locale.

### 2. Idempotency on POST /expenses

Each form submission carries a client-generated UUID (`idempotencyKey`). The DB has a `UNIQUE` constraint on `idempotency_key`.

| Scenario | Behaviour |
|---|---|
| Button clicked twice | Disabled during in-flight request; only one network call fires |
| Network timeout → client retry | Client keeps the same UUID; server finds existing record and returns `200` |
| Two simultaneous retries (race) | Second `INSERT` throws `23505` (unique violation); caught and resolved by looking up the existing row |
| Page refresh before success | New UUID generated on mount; user re-fills the form — intentional (see Trade-offs) |

### 3. Always sort date DESC

The list is always ordered by `date DESC, created_at DESC` — newest expense date first, insertion time as the tiebreaker. The `sort=date_desc` query parameter is accepted (and always sent by the frontend) but the default is already sensible. A `sort=date_asc` toggle could be added trivially.

### 4. Server-side filtering, client-side aggregation

Category filtering is done server-side (`WHERE category = ?`). This scales as rows grow — we never pull the full table into the client just to filter it.

The **total** and **category breakdown** are computed client-side from the returned slice, which is correct because the slice is already the filtered set.

### 5. Drizzle ORM over Prisma

Drizzle generates SQL that is easy to audit, has a tiny runtime footprint, and works with Neon's HTTP driver without a connection pool. For serverless/edge environments this is meaningfully better than Prisma's connection management overhead.

### 6. SWR for data fetching

SWR provides automatic revalidation, request deduplication, and clean loading/error states with minimal boilerplate. After a successful POST, a global `mutate` call invalidates all `/api/expenses*` cache keys regardless of which category filter is active, so the list always reflects the latest state.

---

## API reference

### `POST /api/expenses`

Create a new expense. **Safe to retry** — duplicate `idempotencyKey` values return the existing record without inserting again.

**Request body**
```json
{
  "idempotencyKey": "<uuid-v4>",
  "amount": 250.50,
  "category": "Food & Dining",
  "description": "Lunch",
  "date": "2024-04-22"
}
```

**Response**
- `201 Created` — new record inserted
- `200 OK` — duplicate key; existing record returned unchanged
- `422 Unprocessable Entity` — validation failed

```json
{
  "id": "6424fdea-5451-4b32-86a3-6657e2554a9d",
  "amountPaise": 25050,
  "category": "Food & Dining",
  "description": "Lunch",
  "date": "2024-04-22",
  "createdAt": "2024-04-22T10:30:00.000Z"
}
```

> **Note on `amountPaise`:** the field is intentionally named `amountPaise` (integer, ₹1 = 100 paise) rather than `amount` to make the unit unambiguous in the raw JSON. The UI always displays it as `₹X.XX`.

### `GET /api/expenses`

List expenses, sorted newest expense-date first.

| Query param | Type | Description |
|---|---|---|
| `category` | `string` | Filter by exact category name (optional) |
| `sort` | `"date_desc"` | Accepted but default behaviour is already date-descending |

**Available categories:** Food & Dining, Transport, Shopping, Entertainment, Health & Medical, Bills & Utilities, Education, Travel, Other

---

## Database schema

```sql
CREATE TABLE expenses (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key  VARCHAR(255) UNIQUE NOT NULL,
  amount_paise     INTEGER      NOT NULL,
  category         VARCHAR(100) NOT NULL,
  description      TEXT         NOT NULL,
  date             DATE         NOT NULL,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_expenses_category ON expenses(category);
CREATE INDEX idx_expenses_date     ON expenses(date);
```

**Why no `CHECK (amount_paise > 0)`?** Zod on the API layer already rejects non-positive amounts before they reach the DB. A check constraint is a good belt-and-suspenders addition for production — intentionally left out to keep the schema minimal for this exercise.

---

## Running tests

```bash
npm test
```

All 10 unit tests pass. Coverage:

| Test | What it verifies |
|---|---|
| `rupeesToPaise` — whole amounts | Basic conversion |
| `rupeesToPaise` — fractional | No floating-point drift on common values |
| `rupeesToPaise` — IEEE-754 edge case | Documents that `1.005 * 100 = 100.4999...`; real user inputs (≤2 d.p.) are always exact |
| `paiseToRupees` | Round-trip accuracy |
| `sumPaise` — basic | Correct integer addition |
| `sumPaise` — empty | Returns 0 |
| `sumPaise` — float safety | `10 + 20 = 30` exactly, not `0.30000...` |
| `formatINR` — symbol and value | Contains `₹` and correct decimal |
| `formatINR` — zero | `₹0.00` |
| `formatINR` — Indian grouping | 1 lakh formats as `1,00,000` |

---

## Deployment (Vercel)

1. Push to GitHub.
2. Import the repo in [Vercel](https://vercel.com).
3. Add `DATABASE_URL` as an environment variable (your Neon connection string).
4. Deploy — Vercel auto-detects Next.js; no additional configuration needed.

Neon's serverless HTTP driver works without a persistent connection pool, making it a natural fit for Vercel's serverless functions.

---

## Trade-offs & intentional omissions

| What | Why |
|---|---|
| `drizzle-kit push` instead of migration files | Faster to iterate during development; production would use `generate` + `migrate` with CI enforcement |
| Page refresh loses idempotency key | Persisting the key in `localStorage` would handle the "submitted but not sure if it went through" case, but adds complexity not warranted by the timebox. The user simply re-submits. |
| Optimistic UI | SWR revalidation after POST is near-instant given Neon's low latency; optimistic updates would add code complexity for negligible UX gain here |
| Edit / delete expenses | Not in the acceptance criteria |
| Pagination | Unnecessary at this scale; cursor-based pagination can be added when needed |
| Authentication / multi-user | Out of scope; a real app would add Clerk or NextAuth |
| Rate limiting | Would add `@upstash/ratelimit` in production |
| `CHECK (amount_paise > 0)` DB constraint | Zod covers this; DB constraint is good defence-in-depth for production |
| Decimal.js / big.js | Integer paise storage eliminates the need for a big-decimal library entirely |

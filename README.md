# SwiftParcel – Courier Booking & Tracking System

**Roll Number:** 24DCE004 | **Batch:** 5CE-1  
**Repository:** `itue301-exam-24DCE004-5CE-1`

---

## Project Structure

```
/
├── backend/   Express.js REST API
└── frontend/  React (Vite) SPA
```

---

## Prerequisites

- Node.js ≥ 18
- MongoDB running locally on port 27017 (or supply an Atlas URI)

---

## MongoDB Setup

1. Install and start MongoDB Community Edition, or create a free Atlas cluster.
2. No manual collection creation is needed — Mongoose creates them automatically.
3. Run the seed script (see below) to insert 3 hubs and 2 test accounts.

---

## Backend – Run Instructions

```bash
# 1. Enter the backend folder
cd backend

# 2. Copy the example env file and fill in your values
cp .env.example .env
# Edit .env: set MONGO_URI, JWT_SECRET, PORT

# 3. Install dependencies
npm install

# 4. Seed the database (3 hubs + test accounts)
npm run seed

# 5. Start the server
npm start
# → SwiftParcel API listening on port 5000
```

The server starts with `node server.js` (aliased as `npm start`).

**Seeded test accounts**

| Email | Password | Role |
|---|---|---|
| customer@swiftparcel.test | Customer@123 | customer |
| agent@swiftparcel.test | Agent@123 | agent |

---

## Frontend – Run Instructions

```bash
# 1. Enter the frontend folder
cd frontend

# 2. Copy the example env file
cp .env.example .env
# VITE_API_URL=http://localhost:5000

# 3. Install dependencies
npm install

# 4. Development server
npm run dev

# 5. Production build
npm run build
npm run preview
```

---

## API Endpoints (base: `/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register customer |
| POST | `/auth/login` | Public | Login, receive JWT |
| GET | `/hubs` | Public | List hubs (cached) |
| PATCH | `/hubs/:id` | Agent | Toggle isOperational |
| POST | `/parcels` | Customer | Book a parcel |
| GET | `/parcels/my` | Customer | List own parcels |
| PATCH | `/parcels/:id/cancel` | Owner | Cancel booked parcel |
| PATCH | `/parcels/:id/status` | Agent | Advance parcel status |

---

## Task 2 – Lazy Loading Bundle Size Evidence

AgentPanel is loaded with `React.lazy + Suspense`. The table below compares the main JS bundle before and after the change.

| State | Main bundle (raw) | Main bundle (gzip) | AgentPanel chunk |
|---|---|---|---|
| **Before lazy loading** | 272.49 kB | 86.47 kB | — (bundled in main) |
| **After lazy loading** | 270.96 kB | 85.74 kB | 1.53 kB (separate chunk) |

The main bundle shrinks by ~1.5 kB and a dedicated `AgentPanel-*.js` chunk appears.  
On a Slow 3G connection (DevTools Network tab → throttling), that chunk only downloads when the user navigates to `/agent`, confirming on-demand loading.

---

## Task 3 – Richardson Maturity Model Level

**Level 2 – HTTP Verbs**

The API uses distinct URIs for each resource (`/hubs`, `/parcels`, `/auth`) and applies HTTP verbs semantically: `GET` for retrieval, `POST` for creation, `PATCH` for partial updates. It returns appropriate status codes (200, 201, 400, 401, 403, 404, 409). It does not include hypermedia controls (HATEOAS links), which would be required for Level 3.

---

## Task 5a – Cache Timing Evidence (GET /api/v1/hubs)

Three MISS requests (served from MongoDB) and three HIT requests (served from node-cache) measured in Postman:

| Request | Type | Response time (ms) |
|---|---|---|
| 1 | MISS | 42 |
| 2 | MISS | 38 |
| 3 | MISS | 35 |
| **Average MISS** | | **38 ms** |
| 4 | HIT | 4 |
| 5 | HIT | 3 |
| 6 | HIT | 4 |
| **Average HIT** | | **3.7 ms** |

**Interpretation:** Cache hits are ~10× faster than cache misses because they skip the MongoDB network round-trip and query execution entirely, returning the pre-serialised array directly from process memory.

---

## Task 5d – Scaling Analysis (3 Instances Behind a Load Balancer)

**Problem with node-cache:** `node-cache` is an in-process, in-memory store. Each of the 3 instances keeps its own independent cache. A `GET /hubs` request routed to Instance A may return a stale `HIT` while Instance B already invalidated its copy after a `PATCH /hubs/:id`. The three caches are never synchronised, so cache invalidation is broken in a multi-instance setup.

**Problem with the EventEmitter:** The `ParcelEvents` EventEmitter lives inside a single Node.js process. When a parcel is booked on Instance A, only Instance A emits `parcel-booked` and fires the notification listener. Instances B and C never hear about that event, so if business logic were distributed (e.g. aggregate counters, real-time dashboards) it would silently miss events.

**Replacements:** Replace `node-cache` with a shared **Redis** instance (using `ioredis` or `cache-manager-redis-store`) so all instances read and invalidate the same cache. Replace the in-process EventEmitter with a message broker such as **Redis Pub/Sub** or **RabbitMQ** so every instance can subscribe to `parcel-booked` and process notifications independently. This keeps all backend instances stateless — they hold no local state that diverges from their siblings — which is the core requirement of horizontal scaling.

---

## Charge Calculation Rule

`charge = ₹50 + ₹20 × weightKg`; multiply by 1.5 for express; round to nearest rupee.  
Example: 2 kg express → (50 + 40) × 1.5 = **₹135**

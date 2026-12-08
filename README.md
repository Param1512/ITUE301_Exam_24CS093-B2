# SwiftParcel Courier Booking and Tracking System

**Shah Param · 24CS093**<br>
**ITUE301 AWDF External Examination Set A**

## Project description

SwiftParcel lets customers register, log in, book courier shipments from operational hubs, and track their parcels by status. The booking page shows a live estimate, and the API calculates the final charge and issues a unique tracking ID. Owners can cancel booked parcels. Agents can toggle hub availability and advance parcel status through the API. The agent-only page loads on demand and serves as a placeholder for status controls.

The backend caches the public hub list for 60 seconds and invalidates it after a hub toggle. After a booking response finishes, a background listener simulates an SMS notification with a two-second delay.

## Technology stack

- **Frontend** — React, Vite, React Router DOM, Fetch API, and plain CSS
- **Backend** — Node.js, Express, CommonJS JavaScript, dotenv, and CORS
- **Database** — Local MongoDB with Mongoose, using the `Customer`, `Hub`, and `Parcel` collections
- **Authentication** — bcrypt password hashing and JSON Web Tokens (JWT)
- **Cache and events** — node-cache and Node.js EventEmitter

## Folder structure

```text
backend/
  server.js              Express setup and MongoDB connection
  seed.js                Idempotent hub seed
  cache.js               Shared in-process cache
  models/                Customer, Hub, and Parcel schemas
  middleware/            Logging, authentication, authorization, validation, and errors
  routes/                Authentication, hub, and parcel endpoints
  events/                Shared parcel event emitter
  listeners/             Simulated notification listener
  .env.example           Backend environment template
frontend/
  src/
    App.jsx              Routes and lazy-loaded AgentPanel
    api.js               API base URL and fetch helper
    components/          Navigation, route protection, and parcel cards
    context/             Authentication and session state
    pages/               Login, booking, parcel history, and agent panel
    index.css            Application styles
  .env.example           Frontend environment template
```

## Local setup

Use Node.js 20.19+ on the 20.x release line or Node.js 22.12+. Install MongoDB Community Server and start the local MongoDB service on port `27017`. In MongoDB Compass, connect to `mongodb://127.0.0.1:27017`. MongoDB creates the `swiftparcel` database when the application initializes its collections or the seed writes the hubs.

### Backend

From the repository root, open PowerShell and run:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

If `backend/.env` already exists, keep it and skip the copy. Configure these variables in that file:

| Variable | Local value |
| --- | --- |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/swiftparcel` |
| `PORT` | `5000` |
| `JWT_SECRET` | A locally generated random secret |

To replace the template's placeholder directly, run this from `backend`. It writes the secret without printing it.

```powershell
node -e "const fs = require('node:fs'); const crypto = require('node:crypto'); const env = fs.readFileSync('.env', 'utf8'); fs.writeFileSync('.env', env.replace('replace_with_a_random_secret', crypto.randomBytes(32).toString('hex')));"
```

Keep the real `.env` out of Git. With MongoDB running, seed the hubs and start the API:

```powershell
npm run seed
npm start
```

The seed inserts Ahmedabad Central and Vadodara Hub as operational and Surat Hub as non-operational. Running it again preserves existing hub records. The API listens at `http://localhost:5000/api/v1`.

### Frontend

From the repository root, open a second PowerShell window and run:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

If `frontend/.env` already exists, keep it and skip the copy. Set `VITE_API_URL=http://localhost:5000/api/v1` in that file. Open `http://localhost:5173` or the URL printed by Vite.

### Production build and local preview

From `frontend`, with the backend running:

```powershell
npm run build
npm run preview
```

Vite writes the build to `frontend/dist`. Open the preview URL printed by Vite, normally `http://localhost:4173`.

## REST endpoints

Send `Authorization: Bearer <token>` on protected requests. The login token expires after one hour.

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | Create a customer account | Public |
| POST | `/api/v1/auth/login` | Verify credentials and issue a JWT | Public |
| GET | `/api/v1/hubs` | List hubs and their availability | Public |
| PATCH | `/api/v1/hubs/:id` | Toggle a hub's operational status | Agent |
| POST | `/api/v1/parcels` | Book a parcel, calculate its charge, and issue a tracking ID | Customer |
| GET | `/api/v1/parcels/my` | List the signed-in customer's parcels, newest first | Customer |
| PATCH | `/api/v1/parcels/:id/cancel` | Cancel a booked parcel | Authenticated parcel owner |
| PATCH | `/api/v1/parcels/:id/status` | Advance the parcel to the next delivery status | Agent |

Both parcel PATCH routes accept a tracking ID or MongoDB ObjectId. The status route takes a JSON body with `status` and follows `booked → in-transit → out-for-delivery → delivered`. A successful booking returns HTTP `201`. The backend terminal shows the booking response log before the notification completes.

## Demo accounts

1. Open SwiftParcel, select **Create a customer account**, and enter a name, email, and password. Phone is optional. Then log in with the same email and password. Use this account to book and cancel a parcel.
2. Register a second account if you want to keep a separate customer for the demo. Public registration assigns the `customer` role to every new account.
3. In MongoDB Compass, connect to `mongodb://127.0.0.1:27017` and open **swiftparcel → Customer → Documents**. Find the document by its email, edit the `role` field to the string `agent`, and save the document.
4. Log out and log in again with that account to obtain a JWT with the new role. The app opens `/agent`. Use the agent JWT to test the hub toggle and parcel status endpoints.

## Richardson Maturity Model

SwiftParcel is **Level 2** because the API uses resource-based URLs, appropriate HTTP methods, and status codes such as `201`, `403`, and `404`. It does not implement the HATEOAS links required for Level 3.

## Before and after lazy loading

Record the size of the main `index-*.js` file from each `npm run build` output. The after build also emits a separate `AgentPanel-*.js` chunk.

| Build | Main JavaScript bundle (kB) | Main JavaScript gzip (kB) |
| --- | ---: | ---: |
| Before lazy loading | Pending | Pending |
| After lazy loading | Pending | Pending |

## Hub cache response times

Use the same timing method for six `GET /api/v1/hubs` requests and group the readings by the `X-Cache` header. For each pair, make a request after startup, cache expiry, or a successful hub toggle to get a `MISS`, then repeat it within 60 seconds to get a `HIT`.

| Cache result | Run 1 (ms) | Run 2 (ms) | Run 3 (ms) | Average (ms) |
| --- | ---: | ---: | ---: | ---: |
| MISS | Pending | Pending | Pending | Pending |
| HIT | Pending | Pending | Pending | Pending |

**Interpretation pending.** Once the six readings are available, compare the two averages to see whether serving the cached hub list reduced response time in this test.

## Scaling analysis

Each backend instance has its own node-cache, so invalidating one cache leaves the others untouched. Replace it with shared Redis caching.<br>
EventEmitter is process-local, and queued work can be lost if an instance crashes.<br>
Replace EventEmitter with a durable message queue such as RabbitMQ or Redis-backed BullMQ and process jobs with workers.<br>
Shared external services support stateless backend instances behind a load balancer.

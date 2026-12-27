# SmartSense — Unified Smart Healthcare Monitoring System

**One Dashboard. Multiple Devices. Smarter Patient Monitoring.**

- **GitHub Repository:** https://github.com/Smart-Senses/SmartSense
- **Live Frontend (Vercel):** https://smartsense-one.vercel.app

SmartSense is a full-stack clinical monitoring web platform built around the architecture in `SmartSense In short.pdf` (BIT Mesra, Off Campus Patna — Rishav Raj, Roll No. `BTECH/15061/26`, mentored by Dr. R. S. Pandey). It unifies three bedside modules onto one centralized nursing dashboard and real-time alert feed:

1. **DripSense (IV Infusion Monitoring)** — Non-invasive drop-rate and gravimetric volume monitoring combining an optical IR drop sensor with a 24-bit ADC load cell (**Sensor Fusion**) to classify infusions (`Starting`, `Normal`, `Abnormal`, `Stopped`, `Near Empty`, `Completed`) while remaining isolated outside the sterile fluid path.
2. **OxygenSense (O2 Equipment & SpO2 Monitoring)** — Strictly read-only monitoring node capturing concentrator flow, device alarms, and paired pulse oximeter SpO2 saturation (`Normal`, `Alarm`, `Fault`, `Low SpO2`).
3. **BPSense (Blood Pressure & Pulse Telemetry)** — Captures systolic, diastolic, and pulse readings against clinician-configured bounds (`Normal`, `Outside Limits`, `Device Error`).

> **Prototype Disclaimer:** Concept/prototype design — not a certified medical device. Default ward telemetry represents illustrative sample data, not real patient readings or universal clinical thresholds.

---

## Architecture & Tech Stack

- **Frontend (`frontend/`)** — Deployed on **Vercel**
  - Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide icons
  - Multi-page responsive UI (`/`, `/dashboard`, `/modules`, `/pilot`)
  - Live Server-Sent Events (SSE) ward updates, role modes (`Nurse`, `Physician`, `Biomed`), interactive SVG trend chart, bed threshold tuning, fault/event injection, alert acknowledgement/resolution, CSV telemetry export, and hospital pilot onboarding
- **Backend (`backend/`)** — Deployed on **Render**
  - Node.js + Express 5 + TypeScript + Zod validation + Helmet + CORS
  - Deterministic Sensor Fusion & clinical threshold classifier (`src/domain/classifier.ts`)
  - Real-time SSE broadcast bus (`src/services/streamBus.ts`)
  - Atomic JSON file repository (`src/storage/store.ts`) with baseline seed data (`src/domain/seed.ts`)

## Project Structure

```text
SmartSense/
├── backend/                     # Express 5 + TypeScript REST & SSE API (Render)
│   ├── src/
│   │   ├── config/env.ts        # Environment configuration & CORS normalization
│   │   ├── domain/              # Sensor fusion classifier & 4-bed prototype seed
│   │   ├── middleware/          # Zod body validation & error handling
│   │   ├── routes/              # /api/health, /beds, /alerts, /telemetry, /pilot-requests, /audit
│   │   ├── services/            # Monitoring state machine, SSE bus & pilot service
│   │   ├── storage/store.ts     # Atomic JSON persistence
│   │   └── tests/api.test.ts    # Automated unit & integration tests
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/                    # Next.js 16 App Router web application (Vercel)
│   ├── src/
│   │   ├── app/                 # Routes: /, /dashboard, /modules, /pilot
│   │   ├── components/          # Header, Footer, StatusBadge, SparkTrendChart
│   │   ├── features/            # Overview flows & Live Ward Console components
│   │   ├── lib/                 # Typed API client & clinical formatters
│   │   └── types/monitoring.ts  # Shared clinical telemetry contracts
│   ├── .env.example
│   ├── .vercelignore
│   ├── vercel.json
│   └── package.json
├── render.yaml                  # Render Blueprint for backend deployment
├── SmartSense In short.pdf      # Original project specification brief
└── README.md
```

---

## REST & Streaming API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service readiness, bed count, active alerts, simulator flag |
| `GET` | `/api/beds` | Full ward snapshot, beds, alerts, and summary metrics |
| `POST` | `/api/beds` | Admit/register a new monitored bed (`physician` / `biomed`) |
| `PATCH` | `/api/beds/:id/thresholds` | Update clinician thresholds & re-evaluate alerts |
| `POST` | `/api/beds/:id/telemetry` | Ingest manual telemetry packet |
| `POST` | `/api/beds/:id/simulate` | Trigger preset events (`occlusion`, `near-empty`, `fusion-fault`, `low-spo2`, `o2-alarm`, `high-bp`, `refill-bag`, `normalize`) |
| `GET` | `/api/alerts` | List ward alerts and counts |
| `POST` | `/api/alerts/:id/acknowledge` | Acknowledge alert with optional clinical note |
| `POST` | `/api/alerts/:id/resolve` | Resolve alert with optional clinical note |
| `GET` | `/api/telemetry/stream` | Server-Sent Events (SSE) live stream (`ward:update`, `simulator:state`) |
| `POST` | `/api/simulator/toggle` | Start or pause periodic ward simulation ticks |
| `POST` | `/api/simulator/step` | Advance one simulation cycle |
| `POST` | `/api/ward/reset` | Reset beds and alerts to baseline (preserves pilot inquiries & audit log) |
| `GET` | `/api/export/telemetry.csv` | Download ward telemetry history as CSV |
| `GET` / `POST` | `/api/pilot-requests` | List or submit hospital pilot evaluation requests |
| `GET` | `/api/audit` | Fetch timestamped system and clinical action log |

---

## Local Development

### Prerequisites

- **Node.js** `>= 20` and **npm**

### 1. Run the Backend API (`http://localhost:4000`)

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Verify backend checks:

```bash
cd backend
npm run typecheck
npm run build
npm test
```

### 2. Run the Frontend App (`http://localhost:3000`)

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Verify frontend checks:

```bash
cd frontend
npm run typecheck
npm run lint
npm run build
```

---

## Deployment

### Step 1: Deploy Backend on Render

You can deploy either via the included [`render.yaml`](./render.yaml) Blueprint or manually as a Render **Web Service**:

1. Sign in to [Render](https://dashboard.render.com) and click **New + -> Web Service**.
2. Connect your GitHub repository (`Smart-Senses/SmartSense`).
3. Configure service settings:
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install --include=dev && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Add **Environment Variables**:
   - `NODE_ENV` = `production`
   - `PORT` = `10000` (Render also assigns `$PORT` automatically)
   - `CORS_ORIGIN` = `https://smartsense-one.vercel.app` (comma-separate multiple URLs if you also allow preview domains)
   - `DATA_FILE` = `./data/smartsense.json`
   - `SIMULATION_INTERVAL_MS` = `6000`
5. *(Optional for durable persistence)* Attach a **Render Persistent Disk** mounted at `/opt/render/project/src/backend/data` (or set `DATA_FILE` to your disk mount path) so pilot submissions and custom beds survive container restarts.
6. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `{"status":"ok",...}`.

### Step 2: Connect Frontend on Vercel to Render

The frontend is already deployed at **https://smartsense-one.vercel.app**. Once your Render backend URL is live:

1. Open the **smartsense** project in [Vercel](https://vercel.com/algospider/smartsense/settings/environment-variables) (or run `npx vercel env add NEXT_PUBLIC_API_URL production` inside `frontend/`).
2. Set:
   - `NEXT_PUBLIC_API_URL` = `https://<your-render-service>.onrender.com` (no trailing slash)
3. Redeploy Vercel (`npx vercel deploy --prod --project smartsense` inside `frontend/`, or click **Redeploy** in the Vercel dashboard) so the production Next.js client bundle points to your Render API.

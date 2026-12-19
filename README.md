# CloudWise — Make Smarter Cloud Decisions

**Project:** CloudWise · **Problem chosen:** 2 — Service-Model and Cost Advisor  
**Student:** Vedanshi Saini · **Roll number:** Add your university roll number · **Section:** Add your section

> A cloud planning dashboard that recommends service and deployment models, compares simulated ABES Cloud costs, and demonstrates 24-hour elasticity.

## System parameters

The fixed parameters are stored in `lib/config.ts`.

| Parameter | Value |
|---|---:|
| Target utilisation | 70% per instance |
| Minimum instances | 1 at every hour |
| Scale-up delay | 1 hour |
| Billing month | 30 days / 720 hours |

Instances needed = ceiling(requests per second ÷ (instance capacity × 0.70)), with a minimum of one instance.

## Technical architecture

- **Frontend:** Next.js App Router and React, deployed on Vercel (PaaS).
- **Backend:** Next.js Route Handlers / serverless functions on Vercel (PaaS).
- **Database:** Neon Postgres Free (managed database service / PaaS) stores saved scenario JSON.
- **Object storage:** Not required by this problem.
- **Stateless design:** API requests do not rely on server memory or local disk. Saved scenarios are stored in Neon.

## ABES Cloud fictional rate card

| Option | Price | Capacity |
|---|---:|---:|
| IaaS Small | ₹4/hour | 100 req/s |
| IaaS Medium | ₹8/hour | 200 req/s |
| IaaS Large | ₹16/hour | 400 req/s |
| Reserved IaaS | 40% off, all 720 hours | Same as selected VM |
| PaaS | ₹6/hour/instance | 150 req/s |
| SaaS | ₹150/user/month | Unlimited |
| On-premise | ₹2,40,000 / 36 months + ₹3,000/month upkeep | 400 req/s |
| Storage | ₹2/GB-month | — |
| Data transfer out | ₹5/GB | — |

All values are fictional simulation values; no real cloud provider is billed.

## Features

1. Workload form with 24 hourly traffic values and workload templates.
2. Deterministic IaaS/PaaS/SaaS and deployment-model recommendation with explanations and a separate decision-rules page.
3. Monthly cost comparison for on-demand IaaS, reserved IaaS, PaaS, SaaS and on-premise, with compute, storage and transfer separated.
4. 24-hour elasticity simulation, fixed-peak comparison, over-provisioning waste, savings and SLA breach hours.
5. Save scenarios to Neon and share them at `/scenario/{id}`.
6. Load and compare saved scenarios side by side.
7. JSON REST endpoint: `POST /api/estimate`.
8. Bonus: on-premise/cloud break-even calculation, reserved-base plus on-demand mixed plan calculation, and browser-based PDF report export using Print → Save as PDF.

## Setup and API

Requirements: Node.js 20 or later and a Neon Postgres database.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `DATABASE_URL` in `.env.local` to the Neon Postgres connection string. The scenario table is created automatically on first save/list request.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Mandatory deployment health check |
| GET | `/api/health` | API health check |
| POST | `/api/estimate` | Validate workload and return recommendations, cost breakdown and simulator |
| GET | `/api/scenarios` | List saved scenarios |
| POST | `/api/scenarios` | Save a scenario in Neon |
| GET | `/api/scenarios/{id}` | Retrieve a shared scenario |

Example estimate request:

```json
{
  "name": "College ERP",
  "users": 800,
  "traffic": [8,6,5,4,4,6,12,28,55,72,88,95,90,84,76,70,82,96,78,54,35,24,16,10],
  "storageGb": 100,
  "dataOutGb": 250,
  "needsOsControl": false,
  "dataOnCampus": false
}
```

## Proof of zero cost

The intended deployment uses Vercel Hobby, Neon Free and GitHub. No card was entered and no paid plan was started. This statement must be confirmed by the student before submission. Configure only free plans; stop if a platform asks for payment details.

## Scaling to 800 users

The application is stateless and its API routes can run as serverless functions. At 800 concurrent users, database connection/query capacity and serverless concurrency are likely bottlenecks before local application state. Neon connection pooling and the Vercel serverless platform can scale request handling within free-tier limits; free-tier quotas are not a production guarantee. The workload simulator models compute elasticity separately from actual hosting capacity.

## Architecture diagram

See [docs/cloudwise-architecture.pdf](docs/cloudwise-architecture.pdf) for the architecture diagram (PDF). The editable Mermaid source is in [docs/architecture.md](docs/architecture.md).

## Important links

- Live demo: Add after deployment.
- Health endpoint: `/health`.
- GitHub: https://github.com/vedanshi2007/cloudwise
- Demo video: Add your 2–3 minute unlisted video link.

## Declaration

This is an individual student project. AI assistance used: ChatGPT for implementation guidance and code drafting. The student must review, test, understand and be able to explain every submitted file and feature before declaring the work as their own.

# CloudWise — Make Smarter Cloud Decisions

**Project:** CloudWise · **Problem chosen:** 2 — Service-Model and Cost Advisor  
**Student:** Vedanshi Saini · **Roll number:** Add your university roll number · **Section:** Add your section

> Cloud workload advisor for service models, deployment choices, simulated costs and elastic scaling.

## System parameters

The fixed parameters are stored in `lib/config.ts` and are shared by every student.

| Parameter | Value |
|---|---:|
| Target utilisation | 70% per instance |
| Minimum instances | 1 at every hour |
| Scale-up delay | 1 hour |
| Billing month | 30 days / 720 hours |

Instances needed = ceiling(requests per second ÷ (instance capacity × 0.70)), with a minimum of one instance.

## Architecture and service model per layer

| Layer | Technology / model | Responsibility |
|---|---|---|
| Frontend | Next.js + React, deployed on Vercel (PaaS) | Workload input, charts, comparisons and scenario views |
| Backend | Next.js Route Handlers / serverless functions (PaaS) | Validation, recommendation engine, cost calculation and REST API |
| Database | Neon Postgres Free (managed database / PaaS) | Persistent saved scenarios and shareable scenario IDs |
| Object storage | Not required | No uploaded workload files or report objects are stored |
| External cloud billing | None | All displayed cloud prices are fictional ABES simulation rates |

The app is stateless at the application layer. Scenario data is stored in Neon rather than local server memory.

## Proof of zero cost

The intended deployment uses Vercel Hobby, Neon Free and GitHub. No card was entered and no paid plan was started. **The student must personally verify this statement and the selected free tiers before submission.** Configure only free plans; stop if a platform asks for payment details. Free-tier quotas and availability can change.

## Scaling to 800 users

The application is stateless and its API routes can run as serverless functions. At 800 concurrent users, database connection/query capacity and serverless concurrency are likely bottlenecks before local application state. Neon connection pooling and the Vercel serverless platform can scale request handling within free-tier limits; free-tier quotas are not a production guarantee. The workload simulator models compute elasticity separately from actual hosting capacity. This is an architectural explanation, not a load-test result.

## Setup and API

Requirements: Node.js 20 or later and a Neon Postgres database for persistent scenario saving.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `DATABASE_URL` in `.env.local` to the Neon Postgres connection string. Set `ROLL_NO` to the student's university roll number. The scenario table is created automatically on first save/list request.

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

The response is JSON containing the selected service/deployment models, reasons, all five monthly cost options with compute/storage/transfer split, the hourly elasticity simulation, SLA breach hours and bonus calculations.

## Important links

- Live demo: Add after deployment.
- Health endpoint: `/health` on the deployed domain.
- GitHub: https://github.com/vedanshi2007/cloudwise
- Architecture diagram: [docs/cloudwise-architecture.pdf](docs/cloudwise-architecture.pdf)
- Editable architecture source: [docs/architecture.md](docs/architecture.md)
- Demo video: Add your 2–3 minute unlisted video link.

## Declaration

This is an individual student project. AI assistance used: ChatGPT for implementation guidance and code drafting. The student must review, test, understand and be able to explain every submitted file and feature before declaring the work as their own.

## Rate card and calculation notes

All values below are fictional ABES Cloud simulation values; no real cloud provider is billed.

| Option | Price | Capacity |
|---|---:|---:|
| IaaS Small | ₹4/hour | 100 req/s |
| IaaS Medium | ₹8/hour | 200 req/s |
| IaaS Large | ₹16/hour | 400 req/s |
| Reserved IaaS | 40% discount, billed for all 720 hours | Same as selected VM |
| PaaS | ₹6/hour/instance | 150 req/s |
| SaaS | ₹150/user/month | Unlimited |
| On-premise | ₹2,40,000 / 36 months + ₹3,000/month upkeep | 400 req/s |
| Storage | ₹2/GB-month | — |
| Data transfer out | ₹5/GB | — |

## Features

1. Workload form with user count, 24 hourly traffic values/templates, storage, data transfer, OS control and campus data constraints.
2. Recommendation engine with inspectable rules at `/how-we-decide`.
3. Monthly cost comparison for on-demand IaaS, reserved IaaS, PaaS, SaaS and on-premise.
4. 24-hour elasticity simulation, fixed-peak comparison, over-provisioning waste, savings and SLA breach hours.
5. Save scenarios to Neon and share them at `/scenario/{id}`.
6. Side-by-side comparison of two saved scenarios, including cost breakdowns and simulator metrics.
7. REST endpoint: `POST /api/estimate`.
8. Bonus: exhaustive search across IaaS VM sizes and reserved base counts for the mixed plan; on-premise break-even chart; browser print-to-PDF report export (choose “Save as PDF” in the print dialog).

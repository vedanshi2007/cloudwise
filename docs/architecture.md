# CloudWise architecture

```mermaid
flowchart TB
  U[Student / Evaluator Browser] --> V[Vercel: Next.js UI]
  V --> R[Next.js Route Handlers]
  R --> E[Recommendation + Cost + Elasticity Engine]
  R --> N[(Neon Postgres)]
  E --> R
  R --> V
  V --> U
```

| Layer | Service | Cloud model | Responsibility |
|---|---|---|---|
| UI | Vercel Hobby | PaaS | Hosts the Next.js frontend |
| API | Vercel serverless functions | PaaS | Stateless REST endpoints |
| Compute logic | Next.js application code | PaaS | Recommendations, cost calculation and scaling simulation |
| Database | Neon Postgres Free | DBaaS / PaaS | Persists saved scenario JSON |
| Object storage | Not required | — | No file uploads in the problem statement |

The application stores no important data in process memory or local disk. The database connection string is supplied through the `DATABASE_URL` environment variable and must never be committed.

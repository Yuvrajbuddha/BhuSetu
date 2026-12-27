# BhuSetu Backend Architecture & Integration Guide

BhuSetu uses a **layered Node.js + Express + PostgreSQL (Drizzle ORM)** backend alongside the existing React/Vite frontend. The existing interactive demo workspace continues to run undisturbed until you connect individual UI views to the typed REST service layer (`src/services/apiClient.ts`).

> **ORM Note:** AI Studio Cloud SQL provisions PostgreSQL paired with **Drizzle ORM** (`drizzle-orm`, `drizzle-kit`, `pg`) rather than Prisma. All 16 requested entities, relations, foreign keys, and indexes are modeled in `src/db/schema.ts`.

---

## Directory Layout

| Layer | Location | Responsibility |
| --- | --- | --- |
| Entry Server | `server.ts` | Express 5 server mounting `/api/auth`, `/api/v1/*`, error handling, and Vite middleware (dev) / `dist/` (prod). |
| Database Schema | `src/db/schema.ts` | All 16 PostgreSQL tables, indexes, and Drizzle relations. |
| DB Connection | `src/db/index.ts` | Lazy `pg.Pool` Object Method reading discrete `SQL_*` environment variables (no startup probes or retry loops). |
| DB Helpers | `src/db/users.ts` | Atomic Firebase UID upsert (`onConflictDoUpdate`), role sync, and audit log writer. |
| Seed Script | `src/db/seed.ts` | Idempotent sample data loader (`npm run db:seed`). |
| Auth Libraries | `src/lib/firebase.ts`, `src/lib/firebase-admin.ts` | Client Firebase Auth helper and server-side JWT verifier (static JSON config import). |
| Middleware | `src/middleware/*.ts` | `auth.ts` (JWT + RBAC), `validate.ts` (Zod + pagination), `upload.ts` (Multer allowlist + UUID storage), `errors.ts` (sanitized error responses). |
| REST Routes | `src/server/routes/*.ts` | Modular Express routers under `/api/v1`. |
| Shared Types | `src/shared/types.ts` | Shared TypeScript DTOs, pagination envelope, and RBAC permission map. |
| Frontend API Layer | `src/services/apiClient.ts` | Typed REST client with on-demand bearer token injection and unified error handling. |

---

## Database Entities (16 Tables)

1. `roles` — Role definitions (`admin`, `state_admin`, `officer`, `agency`, `citizen`) and permission arrays.
2. `users` — Authenticated users linked via `uid` (Firebase Auth UID) and `role_id` FK.
3. `states` — State master records.
4. `districts` — Linked to `states.id`.
5. `tehsils` — Linked to `districts.id`.
6. `villages` — Linked to `tehsils.id` (with optional LGD code).
7. `land_owners` — Owner records linked optionally to `users.id` and `villages.id`.
8. `acquisition_projects` — Corridor/project master records linked to `states.id` and creator `users.id`.
9. `land_parcels` — Parcel records linked to `project_id`, `state_id`, `district_id`, `tehsil_id`, `village_id`, and `primary_owner_id`.
10. `acquisition_applications` — Application tracking linked to `project_id`, `parcel_id`, `applicant_user_id`, and `assigned_officer_id`.
11. `notifications` — Role-targeted notices linked to `district_id`, `parcel_id`, and `created_by_user_id`.
12. `compensation_records` — Valuation, approvals, disbursement stages, and transaction log linked to `parcel_id`, `owner_id`, and `approved_by_user_id`.
13. `documents` — File metadata and disk `storage_key` (UUID) linked to `parcel_id`, `project_id`, and `uploaded_by_user_id`.
14. `grievances` — Dispute/objection tickets and timelines linked to `parcel_id`, `district_id`, `claimant_user_id`, and `assigned_officer_id`.
15. `workflow_activities` — Stage history log linked to `project_id` and `actor_user_id`.
16. `audit_logs` — Immutable action trail linked optionally to `actor_user_id`.

---

## Environment Variables

See `.env.example` for the full list (never commit secrets):

- `SQL_HOST` — Cloud SQL Auth Proxy Unix socket directory or host
- `SQL_USER` — Runtime PostgreSQL user (read/write)
- `SQL_PASSWORD` — Runtime PostgreSQL password
- `SQL_DB_NAME` — PostgreSQL database name
- `SQL_ADMIN_USER` / `SQL_ADMIN_PASSWORD` — Used only by `drizzle-kit` in development
- `BHUSETU_AUTH_MODE` — Leave blank for demo + credential mode; set to `strict` to disable demo sessions
- `UPLOAD_DIR` — Optional local upload directory outside `dist/` (default: `./uploads`)

---

## REST API Surface (`/api/v1`)

All endpoints except `/api/v1/health` require a valid `Authorization: Bearer <Firebase ID Token>` header and enforce role-based permissions server-side.

- `GET /api/v1/health` — Lightweight server liveness check.
- `GET /api/v1/states | /districts | /tehsils | /villages` — Supports `page`, `pageSize`, `q`, and parent ID filters.
- `GET/POST/PATCH /api/v1/parcels` & `GET /api/v1/parcels/owners` — Search by parcel code, Khasra, Khata, survey number; filter by state/district/tehsil/village/project/status; sort & paginate.
- `GET/POST /api/v1/projects`, `GET /api/v1/projects/applications`, `GET/POST /api/v1/projects/:id/activities`.
- `GET /api/v1/compensation`, `PATCH /api/v1/compensation/:id/stage`.
- `GET /api/v1/documents`, `POST /api/v1/documents/upload` (multipart, PDF/PNG/JPG/WebP, 10 MB max), `GET /api/v1/documents/:id/download`, `PATCH /api/v1/documents/:id/review`.
- `GET/POST /api/v1/grievances`, `PATCH /api/v1/grievances/:id` (citizens see only their own submitted tickets).
- `GET/POST /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`.
- `GET /api/v1/users/roles`, `GET/PATCH /api/v1/users`, `GET /api/v1/users/audit-logs` (restricted to authorized administrator roles).

Standard list response shape:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 1,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

---

## Local Commands

- `npm run dev` — Start Express + Vite dev server on `http://localhost:3000`.
- `npm run db:push` — Push `src/db/schema.ts` to PostgreSQL via Drizzle Kit.
- `npm run db:seed` — Insert idempotent starter records for roles, geography, corridor, parcel, compensation, and grievance.
- `npm run build` — Build frontend assets to `dist/`.
- `npm start` — Run production Express server serving `dist/` and `/api/*`.

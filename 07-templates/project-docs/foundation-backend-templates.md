# Backend Foundation Templates (`docs/01-foundation/backend/`)

*(Create separate files when API/domain complexity justifies them; combine into `BACKEND-DESIGN.md` for small services.)*

---

## A. `SYSTEM-ARCHITECTURE.md`
1. **Module Boundaries:** [`src/features/<feature>/`, `src/shared/`, `src/infrastructure/` — no cross-feature internal imports]
2. **Inter-Module Communication:** [Public service interfaces, shared contracts, or domain events]
3. **Security & Trust Boundaries:** [Authentication, RBAC/resource ownership checks, rate limits, secret isolation]
4. **Concurrency & Transaction Strategy:** [ACID transaction boundaries, optimistic/pessimistic locking, idempotency]

---

## B. `DATABASE-DESIGN.md`
1. **Entity Relationship Overview:** [ERD diagram + core domain entities]
2. **Schema & Constraints:** [Tables/collections, PK/FK constraints, unique rules, nullability]
3. **Indexing Strategy:** [Query-driven B-Tree/composite indexes and uniqueness indexes]
4. **Migration Policy:** [Sequential reversible migrations, zero-downtime rules, seed/backup strategy]

---

## C. `API-DESIGN.md`
1. **API Conventions:** [Base path, versioning, pagination, filtering, sorting]
2. **Authentication & Authorization:** [Token/session mechanism, per-endpoint permission requirements]
3. **Validation & Error Taxonomy:** [Schema validation (e.g., Zod), standard error envelope `{ code, message, details, requestId }`, HTTP status mapping]
4. **Endpoint Catalog:**
   | Method & Path | Purpose | Auth | Request Schema | Response / Error Codes |
   | :--- | :--- | :--- | :--- | :--- |
   | `POST /api/...` | [Action] | [Role] | [Fields] | `201`, `400`, `403`, `409` |

---

## D. `CODE-DESIGN.md` (Backend)
1. **Feature Folder Layout:** [Controller/Route -> Validator -> Service/Domain -> Repository/Persistence -> Tests]
2. **Layer Responsibilities:** [HTTP parsing in controller; business invariants in service; SQL/ORM queries in repository]
3. **Error Handling & Logging:** [Typed domain errors, structured logging with correlation ID, zero PII/secrets in logs]
4. **Backend Testing Conventions:** [Unit tests for pure domain rules; integration tests for DB/transactions/authz]

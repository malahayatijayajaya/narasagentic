# Technical Requirements Document (TRD) — [Project Name]

## 1. System Topology & Architecture Overview
- **Architecture Pattern:** [e.g., Feature-Based Modular Monolith / Client-Server / CLI]
- **Scale Tier:** [Small / Medium / Large — justify if non-minimal]
- **Architecture Diagrams:** [Links to `docs/04-specifications/` or `docs/diagrams/` if used]

## 2. Technology Stack & Selection Rationale
| Layer | Technology | Version | Rationale & Requirements Fit |
| :--- | :--- | :--- | :--- |
| **Frontend** | [e.g., Next.js / React / Tailwind] | ... | [Why chosen] |
| **Backend** | [e.g., Node.js / Express / REST] | ... | [Why chosen] |
| **Database** | [e.g., PostgreSQL + Prisma] | ... | [Why chosen] |
| **Cache / Infra** | [e.g., None / Nginx / Redis] | ... | [Only if justified by requirements] |

## 3. Technical Constraints & Non-Functional Requirements (NFRs)
- **Performance & Latency:** [Target p95 API latency, UI responsiveness budgets]
- **Scalability & Concurrency:** [Expected load, concurrency control, idempotency]
- **Availability & Reliability:** [Failure handling, retry/fallback behavior, backups]
- **Security Baseline:** [Authn/authz model, password hashing e.g. Argon2id, input validation e.g. Zod, TLS, secret isolation]

## 4. External Integrations
| Integration | Purpose | Auth / Protocol | Failure Fallback |
| :--- | :--- | :--- | :--- |
| [Service A] | [Usage] | [REST / Webhook] | [Degraded mode / retry] |

## 5. Deployment, Environments & Observability
- **Environments:** [Local, Staging, Production]
- **Hosting & CI/CD:** [Target platforms and automated check gates]
- **Logging & Monitoring:** [Structured logs without PII/secrets, health checks, alerting]

## 6. Technical Definition of Done (DoD)
- [ ] Build, linter, and automated test suite pass (`exit code 0`).
- [ ] Security boundaries verified (no hardcoded secrets, authz enforced server-side).
- [ ] Documentation and diagrams synchronized with implementation.

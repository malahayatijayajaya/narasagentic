---
id: STD-BE-001
title: Backend Architecture, Persistence & Transaction Standard
type: standard
domain: backend
scope: global
status: validated
confidence: high
source_project: global-standards
evidence:
  - "06-skills/backend-engineering/SKILL.md"
  - "06-skills/be/SKILL.md"
related: [STD-GIT-001, STD-QA-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [backend, api, database, acid, security]
---

# Backend & Database Standard

- **Authoritative Boundaries:** Keep business rules, validation (`Zod` or equivalent), authentication, authorization/ownership checks (BOLA/IDOR defense), and state invariants on the server/domain layer.
- **Transactional Integrity:** Wrap multi-step state mutations in ACID transactions; use outbox/inbox or idempotency keys where retries or side effects occur; prevent N+1 queries.
- **Schema Governance:** Pause for explicit user approval before modifying DB schemas, migrations, or public API contracts; verify expand-and-contract safety for zero-downtime changes.
- **Shared / Guest Repo Mirroring:** In `ownership: shared | external` repos, inspect 1–2 nearest models, migrations, and service handlers first and mirror the host team's DB naming, ORM, transaction helper, and error contract — never introduce competing patterns or unsolicited stack changes.
- **Playbooks:** Load `06-skills/backend-engineering/SKILL.md` and `06-skills/be/SKILL.md` for REST/gRPC contracts, error taxonomies, and DB integration tests.

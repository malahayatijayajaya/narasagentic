# Specifications, Operations & ADR Templates (`04-specifications/`, `05-operations/`, `ADR`)

*(Create only when module complexity, operational risk, or architectural permanence justifies them.)*

---

## A. `04-specifications/[MODULE]/MODULE-SPECIFICATION.md`
1. **Module Purpose & Boundaries:** [Owned entities, events, and explicit out-of-scope behavior]
2. **Business Rules & State Transitions:** [Invariants, edge cases, state machine]
3. **Contracts & Dependencies:** [Exposed endpoints/interfaces and upstream/downstream callers]
4. **Workflows (`workflows/`):** [Mermaid diagrams for non-trivial branching flows]

---

## B. `05-operations/DEPLOYMENT-AND-ENVIRONMENT.md`
1. **Required Environment Variables:** [Keys and purpose in `.env.example` — zero real secrets]
2. **Build & Release Steps:** [Exact build, migration, and deploy sequence]
3. **Rollback Procedure:** [How to safely revert application and schema changes]

## C. `05-operations/MAINTENANCE-AND-MONITORING.md`
1. **Health Checks & Alerts:** [Endpoints, uptime checks, error rate thresholds]
2. **Logging & Backup Policy:** [Log retention, automated backup schedule, restore verification]

## D. `05-operations/HANDOVER.md`
1. **System Access & Ownership:** [Hosting, repo, CI, and secret-manager locations]
2. **Runbook Links & Known Limitations:** [Operational procedures and open tech debt]

---

## E. Architecture Decision Record (`ADR-NNN-<slug>.md`)
Create **only** for meaningful architectural decisions (database engine, auth model, core framework, major pattern):
- **Status:** Proposed | Accepted | Superseded by ADR-XXX
- **Context:** [Problem, requirements, and constraints forcing a decision]
- **Decision:** [Chosen option and why]
- **Alternatives Considered:** [2-3 rejected options and key tradeoffs]
- **Consequences:** [Positive outcomes, added complexity, and migration/maintenance impact]

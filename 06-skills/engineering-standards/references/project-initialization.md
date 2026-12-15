# Project Initialization & Technology Stack Policy

## 1. Technology Stack Policy

Base every stack decision on **actual project requirements**, never blind habit. Evaluate:
- Functional & performance requirements
- Security & compliance constraints
- Team familiarity & maintainability
- Operational complexity, deployment environment, and cost

### Preferred Starting Point (Modern Web Applications Only)
When building a modern web app and requirements fit, start from this proven, lean baseline unless project needs dictate otherwise:
- **Frontend:** Next.js, React, JavaScript / JSX (or TypeScript when type safety is requested/justified), Tailwind CSS, TanStack Query (when server-state caching/sync is needed).
- **Backend:** Node.js, Express.js, REST API, Prisma ORM.
- **Database:** PostgreSQL.
- **Infrastructure:** Nginx (reverse proxy/static serving where needed), Redis (only when caching, queues, or rate-limiting justify it).
- **Security:** Argon2id password hashing, Zod input validation at boundaries, explicit authn/authz enforcement.

Do not add Redis, message queues, microservices, or extra libraries without a verified requirement.

---

## 2. New Project Initialization Checklist

1. **Assess Scale First:** Classify project as **Small**, **Medium**, or **Large** (see [documentation-standard.md](documentation-standard.md)) and confirm with the user.
2. **Create Minimal Viable Docs:**
   - Always create `README.md`, `docs/01-foundation/PRD.md`, and `docs/01-foundation/TRD.md` (combined on tiny prototypes).
   - Add `docs/01-foundation/shared/GLOBAL-CODING-STANDARDS.md` and `docs/01-foundation/{frontend,backend}/*` when the app has separate UI/API layers.
   - Add `02-planning/`, `03-engineering-governance/`, `.github/`, `CONTRIBUTING.md`, `CHANGELOG.md` proportional to team/project scope.
   - Add `04-specifications/` and `05-operations/` only when modules or deployment complexity require them.
3. **Configure Quality Guardrails Early:**
   - Initialize `.gitignore`, `.env.example`, linter/formatter config, and CI test/build workflow.
   - Set up GitHub Issues/Projects (or check existing tracker) rather than a Markdown backlog.
4. **Pause for Approval:** Present the proposed stack, doc footprint, and initial WBS/roadmap for explicit user approval before scaffolding code.

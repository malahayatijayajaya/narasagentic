# Repository Boundaries & Cross-Project Promotion Protocol

## 1. Strict Ownership Boundaries

### Home Repository (`C:\engineering-intelligence-home`) Owns
- Global agent instructions and workflow governance (`01-agent-instructions/`)
- Cross-project engineering standards (`02-engineering-standards/`)
- Generalized architectural patterns & ADRs (`03-knowledge-base/`)
- Persistent memory taxonomy, incidents, RCAs, lessons, and prevention rules (`04-memory/`, `05-error-intelligence/`)
- Shared reusable skills and document templates (`06-skills/`, `07-templates/`)
- Verified project registry (`08-project-registry/`) and context retrieval policies (`09-context-engine/`)

### Project Repositories Own
- Application source code, tests, build configs, and migrations
- Project-specific `PRD.md`, `TRD.md`, `DATABASE-DESIGN.md`, `API-DESIGN.md`, diagrams, and ADRs
- Project-specific `.agents/rules/*.md` or `AGENTS.md` overrides (e.g., TypeScript exception, domain rules)
- Project-specific implementation plans, bug tickets, visual test evidence, and personal progress logs (e.g., `Engineering Academy/my-learning/`)

### Shared / External Collaboration Repositories Own (`ownership: shared | external`)
- **Host Repo Is Sovereign for Conventions:** `AGENTS.md`/`CLAUDE.md`/`CONTRIBUTING.md`, `.cursor/rules/`, `.github/CODEOWNERS`, code layout, DB schema/ORM/migrations, naming, linters, Git/PR templates, and `docs/` format belong strictly to the host team.
- **No Unsolicited Home Repo Scaffolding:** Never auto-create `.ei/`, `docs/ontology/`, `docs/01..05/`, `changes/`, `.agents/`, `LOG.md`, `SPEC-CONTRACT.md`, or root `AGENTS.md` inside a shared/external repo.
- **Personal Local Overlays Live Outside Team Git:** Keep personal plans, `SPEC-CONTRACT.md`, notes, and scratchpads in `~/.gemini/agent-overlays/<repo-slug>/` or inside `.git/info/exclude` (never committed, never polluting shared `.gitignore`).
- **Home Repo Cognitive Layer Remains Active:** Universal security (`AISVS`), quality/ACID/testing principles (`E3+`), `ponytail` minimalism, and personal error intelligence stay active in guest mode.

### Antigravity Global Config (`~/.gemini/config/`) Owns
- Platform-specific runtime wiring only: thin `AGENTS.md` bootstrapper, `rules/`, `skills.json`, `hooks.json`, `mcp_config.json`, `plugins/`, and `config.json`.

---

## 2. Cross-Project Knowledge Promotion Protocol (8 Steps)

Project insights **never** enter global memory automatically. To promote a finding from Project A for use across Project B+:
1. **Identify Reusable Insight:** Confirm the pattern/error is not tied to Project A's proprietary business domain.
2. **Strip Project Assumptions:** Remove Project A entity names, credentials, URLs, and framework quirks unless explicitly scoped under `applicability`.
3. **Validate Evidence:** Require verified test output (`exit code 0`), official docs, or reproducible RCA.
4. **Define Applicability & Limits:** State exact stack, OS, or tool preconditions (e.g., `Windows cmd /c`, `Next.js App Router`, `PostgreSQL`).
5. **Check Duplicates & Conflicts:** Search `04-memory/INDEX.md`, `05-error-intelligence/INDEX.md`, and `02-engineering-standards/INDEX.md`.
6. **Draft Promotion Proposal:** Create `11-change-management/proposals/PROP-YYYY-NNN-<slug>.md` using `07-templates/memory-proposal-template.md`.
7. **Obtain Explicit Approval:** Wait for user approval.
8. **Persist & Index:** Commit to canonical location, update `11-change-management/changelog.md`, and regenerate indexes.

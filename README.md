# Engineering Intelligence Home (`engineering-intelligence-home`)

Canonical, platform-independent institutional memory, engineering governance, validated standards, and error-intelligence repository for AI coding agents across all projects.

> **Architecture:** Persistent Context & Memory Architecture (Filesystem-First, Provenance-Aware, Progressive Disclosure, Human-Governed).
> **Adapter Boundary:** Antigravity (`~/.gemini/config/`) connects to this repository as a thin runtime adapter. Project repositories own their own source code, PRD/TRD, schemas, and project-specific state.

---

## Directory Map

| Directory | Purpose | Canonical Owner / Write Gate |
| :--- | :--- | :--- |
| [00-governance/](00-governance/architecture-principles.md) | Architecture principles, memory lifecycle, and repository ownership boundaries | Human approval required |
| [01-agent-instructions/](01-agent-instructions/core/global-protocol.md) | Platform-agnostic agent workflow, safety gates, and persona boundaries | Human approval required |
| [02-engineering-standards/](02-engineering-standards/INDEX.md) | Canonical architecture, frontend, backend, testing, Git, and documentation standards | Human approval required |
| [03-knowledge-base/](03-knowledge-base/INDEX.md) | Reusable cross-project architectural patterns and curated ADRs | Human approval required |
| [04-memory/](04-memory/INDEX.md) | Declarative, procedural, and episodic persistent memory catalog | Human approval required |
| [05-error-intelligence/](05-error-intelligence/INDEX.md) | Sanitized incident reports, RCAs, lessons learned, and prevention rules | Human approval required |
| [06-skills/](06-skills/memory-steward/SKILL.md) | Canonical reusable agent skills (`memory-steward`, `incident-rca`, engineering skills) | Human approval required |
| [07-templates/](07-templates/incident-template.md) | Standardized templates for incidents, lessons, prevention rules, proposals, and project docs | Human approval required |
| [08-project-registry/](08-project-registry/INDEX.md) | Verified project workspaces, entrypoints, and stack policy exceptions | Human approval required |
| [09-context-engine/](09-context-engine/retrieval-policy.md) | 7-step retrieval workflow, 4-level progressive disclosure, and evaluation rubric | Human approval required |
| [10-evaluation/](10-evaluation/baseline-validation-report.md) | Scenario A–J validation receipts and periodic memory/retrieval quality audits | Evidence-based reports |
| [11-change-management/](11-change-management/changelog.md) | Staging `proposals/`, `changelog.md`, and `archive/` for superseded records | Agents may draft in `proposals/` |
| [scripts/](scripts/validate-memory.mjs) | Pure Node.js (`v24+`) metadata validator, index builder, and Antigravity hook scripts | Human approval required |

---

## Quick Verification Commands

```powershell
node C:\engineering-intelligence-home\scripts\validate-memory.mjs
node C:\engineering-intelligence-home\scripts\build-indexes.mjs
```

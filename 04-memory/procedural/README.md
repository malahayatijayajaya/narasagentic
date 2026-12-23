# Procedural Memory Map (`04-memory/procedural`)

Reusable procedural memory is stored as executable Agent Skills under [06-skills/](../../06-skills/) and exposed globally via `~/.gemini/config/skills.json`.

| Skill ID | Category | Purpose | Location |
| :--- | :--- | :--- | :--- |
| `memory-steward` | Memory & Context | Retrieval, proposal drafting, `/learn` governance, conflict checks | [06-skills/memory-steward/SKILL.md](../../06-skills/memory-steward/SKILL.md) |
| `incident-rca` | Error Intelligence | Evidence gathering, 5-Whys RCA, recurrence check, prevention rules | [06-skills/incident-rca/SKILL.md](../../06-skills/incident-rca/SKILL.md) |
| `engineering-standards` | Governance | Canonical `01..05` docs, Hybrid Kanban, Git/PR, templates | [06-skills/engineering-standards/SKILL.md](../../06-skills/engineering-standards/SKILL.md) |
| `ponytail` | Craft & Review | 7-step Ladder of Laziness & diff-scoped anti-bloat review | [06-skills/ponytail/SKILL.md](../../06-skills/ponytail/SKILL.md) |
| `backend-engineering` | Backend | API contracts, ACID transactions, queries, backend tests | [06-skills/backend-engineering/SKILL.md](../../06-skills/backend-engineering/SKILL.md) |
| `design-engineering` | Frontend | Motion physics, React 19/Next.js transitions, WCAG 2.2, `break-ui` | [06-skills/design-engineering/SKILL.md](../../06-skills/design-engineering/SKILL.md) |
| `qa-methodology` | QA | Risk-based test strategy, workstation-matched gates, AISVS checks | [06-skills/qa-methodology/SKILL.md](../../06-skills/qa-methodology/SKILL.md) |
| `verification-contract` | Verification | Locked pre-impl `SPEC-CONTRACT`, `E0–E5` evidence matrix, Assurance Report | [06-skills/verification-contract/SKILL.md](../../06-skills/verification-contract/SKILL.md) |
| `mutation-check` | Verification | Diff-scoped temp-dir mutation testing (`E5`) for critical logic/hooks | [06-skills/mutation-check/SKILL.md](../../06-skills/mutation-check/SKILL.md) |
| `verify-app` | Verification | Internal | Generate & run project-local `verify-<app>` E2E real-app harnesses (`E4`) | [06-skills/verify-app/SKILL.md](../../06-skills/verify-app/SKILL.md) |
| `claude-security` | Security | Hunter vs Adversarial Verifier 4-gate vulnerability review (incl. PoC) | [06-skills/claude-security/SKILL.md](../../06-skills/claude-security/SKILL.md) |
| `visual-explainer` | Diagrams & Visuals | Self-contained HTML/SVG diagrams & architecture explainers (Node.js) | [06-skills/visual-explainer/SKILL.md](../../06-skills/visual-explainer/SKILL.md) |
| `engineering-intelligence` | Semantics & RAG | Project-isolated ontology, knowledge graph, hybrid BM25+RRF+graph RAG & integrity validation (`STD-EI-001`) | [06-skills/engineering-intelligence/SKILL.md](../../06-skills/engineering-intelligence/SKILL.md) |
| `excel` | Spreadsheets | Executive Excel reporting, storytelling charts, locale-safe number formats & Windows COM/MCP gotchas | [06-skills/excel/SKILL.md](../../06-skills/excel/SKILL.md) |
| `docx` | Documents | `.docx` creation & OOXML editing via Node `docx` / ZIP XML (skip Python helpers on Windows) | [06-skills/docx/SKILL.md](../../06-skills/docx/SKILL.md) |
| `taste-skill` | UI Art Direction | Anti-slop web/app art direction, palettes, type, browser critique loop | [06-skills/taste-skill/SKILL.md](../../06-skills/taste-skill/SKILL.md) |
| `taste-skill-classics` | UI Art Direction | Alternative/archived style presets (minimalist, brutalist, soft, v1) | [06-skills/taste-skill-classics/SKILL.md](../../06-skills/taste-skill-classics/SKILL.md) |
| `imagegen-skills` | Visual Assets | Brandkit, image-to-code, and web/mobile visual generation workflows | [06-skills/imagegen-skills/SKILL.md](../../06-skills/imagegen-skills/SKILL.md) |
| `humanizer` | Writing | Remove AI writing tells while preserving meaning | [06-skills/humanizer/SKILL.md](../../06-skills/humanizer/SKILL.md) |
| `i-have-adhd` | Writing | Zero-filler formatting, capped lists, single next step | [06-skills/i-have-adhd/SKILL.md](../../06-skills/i-have-adhd/SKILL.md) |
| `pm` / `fe` / `be` / `qa` | Personas | Role-bounded execution playbooks | [06-skills/pm/SKILL.md](../../06-skills/pm/SKILL.md) |

> **Dual Auditors (`adapter/antigravity/agents/`):** `verifier.md` (Project Auditor/Verifier, backed by `scripts/qa/assess-qa.mjs`) and `home-auditor.md` (Home Repo Auditor/Verifier, backed by `scripts/qa/audit-home.mjs`).

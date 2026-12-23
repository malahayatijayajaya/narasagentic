# Procedural Memory Map (`04-memory/procedural`)

Reusable procedural memory is stored as executable Agent Skills under [06-skills/](../../06-skills/) (24 directories) and exposed globally via `~/.gemini/config/skills.json` (single SoT — zero duplicates in `~/.gemini/config/skills/`).

| Skill ID | Category | Origin | Purpose | Location |
| :--- | :--- | :---: | :--- | :--- |
| `memory-steward` | Memory & Context | Internal | Retrieval, proposal drafting, `/learn` governance, conflict checks | [06-skills/memory-steward/SKILL.md](../../06-skills/memory-steward/SKILL.md) |
| `incident-rca` | Error Intelligence | Internal | Evidence gathering, 5-Whys RCA, recurrence check, prevention rules | [06-skills/incident-rca/SKILL.md](../../06-skills/incident-rca/SKILL.md) |
| `engineering-standards` | Governance | Internal | Canonical `01..05` docs, Hybrid Kanban, Git/PR (templates in `07-templates/project-docs/`) | [06-skills/engineering-standards/SKILL.md](../../06-skills/engineering-standards/SKILL.md) |
| `engineering-intelligence` | Ontology, Graph & Integrity | Internal | Project-isolated `.ei/` ontology, graph, hybrid Contextual RAG, 6-dim integrity & `docs/ontology/` | [06-skills/engineering-intelligence/SKILL.md](../../06-skills/engineering-intelligence/SKILL.md) |
| `ponytail` | Craft & Review | Internal | 7-step Ladder of Laziness & diff-scoped anti-bloat review | [06-skills/ponytail/SKILL.md](../../06-skills/ponytail/SKILL.md) |
| `backend-engineering` | Backend | Curated | API contracts, ACID transactions, queries, backend tests | [06-skills/backend-engineering/SKILL.md](../../06-skills/backend-engineering/SKILL.md) |
| `design-engineering` | Frontend | Internal | Motion physics, React 19/Next.js transitions, WCAG 2.2, `break-ui` | [06-skills/design-engineering/SKILL.md](../../06-skills/design-engineering/SKILL.md) |
| `taste-skill` | UI Art Direction | Curated | Anti-slop web/app art direction, palettes, type, browser critique loop | [06-skills/taste-skill/SKILL.md](../../06-skills/taste-skill/SKILL.md) |
| `taste-skill-classics` | UI Art Direction | Curated | Archived/alternative style presets (minimalist, brutalist, soft, v1) | [06-skills/taste-skill-classics/SKILL.md](../../06-skills/taste-skill-classics/SKILL.md) |
| `imagegen-skills` | Visual Assets | Curated | Brandkit, image-to-code, and mobile/web visual generation workflows | [06-skills/imagegen-skills/SKILL.md](../../06-skills/imagegen-skills/SKILL.md) |
| `qa-methodology` | QA | Curated | Risk-based test strategy, workstation-matched gates, AISVS checks | [06-skills/qa-methodology/SKILL.md](../../06-skills/qa-methodology/SKILL.md) |
| `verification-contract` | Verification | Internal | Locked pre-impl `SPEC-CONTRACT`, `E0–E5` evidence matrix, Assurance Report | [06-skills/verification-contract/SKILL.md](../../06-skills/verification-contract/SKILL.md) |
| `mutation-check` | Verification | Internal | Diff-scoped temp-dir mutation testing (`E5`) for critical logic/hooks | [06-skills/mutation-check/SKILL.md](../../06-skills/mutation-check/SKILL.md) |
| `verify-app` | Verification | Internal | Generate & run project-local `verify-<app>` E2E real-app harnesses (`E4`) | [06-skills/verify-app/SKILL.md](../../06-skills/verify-app/SKILL.md) |
| `claude-security` | Security | Curated | Hunter vs Adversarial Verifier 4-gate vulnerability review (incl. PoC) | [06-skills/claude-security/SKILL.md](../../06-skills/claude-security/SKILL.md) |
| `visual-explainer` | Diagrams & Visuals | Curated | Self-contained HTML/SVG diagrams & architecture explainers (Node.js) | [06-skills/visual-explainer/SKILL.md](../../06-skills/visual-explainer/SKILL.md) |
| `docx` | Documents | Curated | `.docx` creation & OOXML editing (prefer Node/ZIP XML on Windows) | [06-skills/docx/SKILL.md](../../06-skills/docx/SKILL.md) |
| `excel` | Spreadsheets | Internal | Human-first `.xlsx` recaps, storytelling charts, Indonesian locale & COM/MCP | [06-skills/excel/SKILL.md](../../06-skills/excel/SKILL.md) |
| `humanizer` | Writing | Curated | Remove AI writing tells while preserving meaning | [06-skills/humanizer/SKILL.md](../../06-skills/humanizer/SKILL.md) |
| `i-have-adhd` | Writing | Internal | Zero-filler formatting, capped lists, single next step | [06-skills/i-have-adhd/SKILL.md](../../06-skills/i-have-adhd/SKILL.md) |
| `pm` / `fe` / `be` / `qa` | Personas | Internal | Role-bounded execution playbooks (`4` directories) | [06-skills/pm/SKILL.md](../../06-skills/pm/SKILL.md) |

> **Dual Auditors (subagents in `~/.gemini/config/agents/`):** `verifier.md` (Project Auditor/Verifier, backed by `scripts/qa/assess-qa.mjs`) and `home-auditor.md` (Home Repo Auditor/Verifier, backed by `scripts/qa/audit-home.mjs`).

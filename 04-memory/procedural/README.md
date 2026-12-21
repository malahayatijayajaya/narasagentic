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
| `qa-methodology` | QA | Test strategy, 1-hop blast-radius, CI gates, AISVS checks | [06-skills/qa-methodology/SKILL.md](../../06-skills/qa-methodology/SKILL.md) |
| `claude-security` | Security | Hunter vs Adversarial Verifier 3-gate vulnerability review | [06-skills/claude-security/SKILL.md](../../06-skills/claude-security/SKILL.md) |
| `visual-explainer` | Diagrams & Visuals | Self-contained HTML/SVG diagrams & architecture explainers (Node.js) | [06-skills/visual-explainer/SKILL.md](../../06-skills/visual-explainer/SKILL.md) |
| `docx` | Documents | `.docx` creation & OOXML editing via Node `docx` / ZIP XML (skip Python helpers on Windows) | [06-skills/docx/SKILL.md](../../06-skills/docx/SKILL.md) |
| `excel` | Spreadsheets & Reporting | Human-first `.xlsx` recaps, storytelling charts, Indonesian locale formats, Windows COM/MCP gotchas | [06-skills/excel/SKILL.md](../../06-skills/excel/SKILL.md) |
| `engineering-intelligence` | Ontology, Graph & Integrity | Project-isolated `.ei/` ontology, knowledge graph, hybrid Contextual RAG, 6-dimension integrity & `docs/ontology/` renderer | [06-skills/engineering-intelligence/SKILL.md](../../06-skills/engineering-intelligence/SKILL.md) |
| `pm` / `fe` / `be` / `qa` | Personas | Role-bounded execution playbooks | [06-skills/pm/SKILL.md](../../06-skills/pm/SKILL.md) |

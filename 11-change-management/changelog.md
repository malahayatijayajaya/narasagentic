# Change Management Log (`11-change-management`)

Traceable ledger of all approved, rejected, and deprecated changes to canonical Home Repository memory and governance.

| Date | Change ID | Type | Summary | Affected Paths | Approval |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `2026-12-15` | `CHG-2026-001` | Bootstrap | Initialized `C:\engineering-intelligence-home` architecture, governance, schemas, templates, project registry, and baseline error intelligence (`INC-2026-001..003`, `PREV-001..003`). | `00-governance/` .. `scripts/` | Approved by user (`proceed`) |
| `2026-12-15` | `CHG-2026-002` | Curated Expansion | Added `session-log-template.md` (`LOG.md`), promoted `visual-explainer` (Node.js) globally, and added `docx` from `anthropics/skills` (`06-skills/` now `20` skills). | `02-engineering-standards/`, `04-memory/`, `06-skills/`, `07-templates/` | Approved by user |
| `2026-12-16` | `CHG-2026-003` | Scale-Adaptive Workflow (`PROP-2026-001`) | Added Track 0/1/2 delivery triage, Conditional Output Verbosity, Context Contracts (`<= 8k` tokens), Spec-Delta/Router/Contract templates, relative Markdown link validation, and `aggregate-failures.mjs`. | `01-agent-instructions/`, `02-engineering-standards/`, `07-templates/project-docs/`, `09-context-engine/`, `scripts/` | Approved by user |
| `2026-12-16` | `CHG-2026-004` | Autonomous Guardrails & Self-Eval | Synced `~/.gemini/config/AGENTS.md`, added `PreInvocation` `context-monitor.mjs` (byte/token/step proof + router check), `PostToolUse`/`Stop` `test-witness.mjs`, `scaffold-project-context.mjs`, and `self-eval.mjs` (5-mutant fault-injection testing). | `scripts/hooks/`, `scripts/`, `~/.gemini/config/AGENTS.md`, `~/.gemini/config/hooks.json` | Approved by user |

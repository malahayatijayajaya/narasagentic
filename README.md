# NarasAgentic — Persistent Engineering Intelligence System

A portable, platform-independent **Home Repository + Global Rules + Personas + Skills + Error Intelligence** kit for AI coding agents (Google Antigravity, Cursor, Claude Code, VS Code).

---

## Quick Start (2 Minutes)

**Prerequisites:** `Git`, `Node.js >= 18` (zero Python or external npm packages required).

```bash
git clone https://github.com/malahayatijayajaya/narasagentic.git
cd narasagentic
node scripts/setup.mjs
```

`setup.mjs` safely backs up any existing `~/.gemini/config/` files (`.bak`), installs the `4` specialized personas (`/pm`, `/fe`, `/be`, `/qa`), wires `AGENTS.md`, `rules/`, `skills.json`, and `hooks.json` to your clone path, and verifies the repository.

### Verify Installation
```bash
node scripts/validate-memory.mjs
node --test scripts/test-home-system.mjs
```

---

## What Is Included

| Directory | Purpose |
| :--- | :--- |
| [adapter/antigravity/](adapter/antigravity/AGENTS.md) | Global `AGENTS.md`, `4` personas (`pm`, `fe`, `be`, `qa`), `model_decision` rules, `skills.json`, and Node.js `hooks.json` |
| [00-governance/](00-governance/architecture-principles.md) | Persistent Context & Memory Architecture, 13-step lifecycle, and repo boundaries |
| [01-agent-instructions/](01-agent-instructions/core/global-protocol.md) | Platform-agnostic workflow, 8-step approval protocol, AISVS C5/C9/C10 |
| [02-engineering-standards/](02-engineering-standards/INDEX.md) | Documentation, Hybrid Kanban, Git/PR, Ponytail minimalism, Backend, Frontend, QA & Security |
| [03-knowledge-base/](03-knowledge-base/INDEX.md) | Reusable cross-project architectural patterns |
| [04-memory/](04-memory/INDEX.md) | Declarative, procedural, and episodic persistent memory catalog |
| [05-error-intelligence/](05-error-intelligence/INDEX.md) | Incident reports, RCAs, lessons learned, and actionable prevention rules (`PREV-*`) |
| [06-skills/](06-skills/memory-steward/SKILL.md) | `20` curated skills (`memory-steward`, `incident-rca`, `ponytail`, `engineering-standards`, `visual-explainer`, `docx`, etc.) |
| [07-templates/](07-templates/incident-template.md) | Memory, proposal, incident, lesson, `LOG.md`, PRD, TRD, and ADR templates |
| [08-project-registry/](08-project-registry/INDEX.md) | Template registry for tracking active project repositories and stack exceptions |
| [09-context-engine/](09-context-engine/retrieval-policy.md) | 7-step retrieval workflow, 4-level Progressive Disclosure, and evaluation rubric |
| [11-change-management/](11-change-management/changelog.md) | Proposal staging (`proposals/`), `changelog.md`, and `archive/` |
| [scripts/](scripts/setup.mjs) | Cross-platform installer (`setup.mjs`), metadata validator, index builder, and hooks |

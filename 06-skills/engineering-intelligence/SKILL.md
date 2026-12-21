---
name: engineering-intelligence
description: Use when initializing a repository's business ontology & knowledge graph, auditing an existing codebase for business-to-technical alignment, analyzing change impact across DB/API/services/UI/workflows, retrieving minimal connected context, validating integrity/drift, or rendering human-readable docs/ontology/ documentation.
---

# Engineering Intelligence (`scripts/ei/cli.mjs`)

Canonical pure Node.js (`v24+`) engine implementing `STD-EI-001` with zero external dependencies and strict per-project isolation (`<repo>/.ei/`).

## Commands

```powershell
# 1. Initialize or audit any repo (creates isolated .ei/ + reports/init-audit.md)
node C:\engineering-intelligence-home\scripts\ei\cli.mjs init --project "<repo>"

# 2. Retrieve minimal connected context (BM25 + exact ID + synonyms + RRF + graph <= 8k tokens)
node C:\engineering-intelligence-home\scripts\ei\cli.mjs retrieve "<task or concept>" --project "<repo>" --budget 4000

# 3. Impact analysis (direct 1-hop + indirect 2-3 hop + workflows + linked tests)
node C:\engineering-intelligence-home\scripts\ei\cli.mjs impact "<nodeId|name|relPath>" --project "<repo>"

# 4. Trace path between business concept and technical implementation
node C:\engineering-intelligence-home\scripts\ei\cli.mjs path "<fromId>" "<toId>" --project "<repo>"

# 5. Validate 6 integrity dimensions (add --strict in CI to fail on warnings/drift)
node C:\engineering-intelligence-home\scripts\ei\cli.mjs validate --project "<repo>"

# 6. Incremental hash-based update after code/doc changes
node C:\engineering-intelligence-home\scripts\ei\cli.mjs update --project "<repo>"

# 7. Render complete human-readable ontology docs (docs/ontology/*.md + Mermaid)
node C:\engineering-intelligence-home\scripts\ei\cli.mjs render-docs --project "<repo>"
```

## Non-Negotiable Rules
1. Never invent unstated business definitions — leave unconfirmed items as `unknown` and ask the human.
2. Never mix `.ei/` data across repositories (`project_id` isolation is enforced by `validate`).
3. Always preserve traditional human SDLC docs (`docs/`) alongside generated `docs/ontology/` and AI `.ei/` files.

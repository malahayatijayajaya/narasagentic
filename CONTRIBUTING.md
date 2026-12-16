# Contributing to NarasAgentic

Contributions follow the repository's **Human-Governed Learning** lifecycle so canonical knowledge, standards, and runtime hooks remain deterministic, portable, and secret-free.

## Governance & Workflow

1. **Draft Proposals First:** Submit new standards, error-intelligence records, or workflow extensions inside `11-change-management/proposals/` with `status: proposed` in YAML frontmatter (start from `07-templates/memory-proposal-template.md`).
2. **Preserve Privacy & Portability:**
   - Never commit personal workspace paths (`C:\Users\...`, `/Users/...`), private project registries, or real client/repo identifiers.
   - Use `path.resolve(import.meta.dirname, ...)` or `os.homedir()` in Node.js scripts, and `{{HOME_REPO_PATH}}` / `{{HOME_REPO_POSIX}}` in `adapter/antigravity/`.
   - Never include raw tokens, `.env` secrets, or credentials (enforced by OWASP AISVS C5 checks).
3. **Follow Ponytail Minimalism:** Prefer Node.js standard library (`node:fs`, `node:path`, `node:test`) with zero third-party `npm` runtime dependencies.

## Verification Checklist (Required Before PR)

Run all three verification commands locally and ensure **exit code `0`**:

```bash
node scripts/validate-memory.mjs
node scripts/build-indexes.mjs --check
node scripts/self-eval.mjs
```

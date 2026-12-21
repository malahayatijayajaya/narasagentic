---
id: PROP-2026-003
title: "Remediate F.1 Audit Defects in EI Engine and PreToolUse Write Guard"
type: proposal
domain: governance
scope: global
status: proposed
confidence: high
source_project: engineering-intelligence-home
evidence:
  - "Independent Architecture Audit & Adversarial Battle Test (commit 42a02f9, 2026-12-21)"
  - "scripts/hooks/write-guard.mjs (lines 98-108)"
  - "scripts/ei/extractors.mjs (lines 117, 664)"
  - "scripts/ei/validate.mjs (lines 550-566)"
related: [STD-EI-001]
supersedes: null
created_at: 2026-12-21
updated_at: 2026-12-21
approved_by: pending
tags: [audit, ei, write-guard, secrets, sql-parser, workflow-graph, api-contract]
---

# Memory Change Proposal: Remediate F.1 Audit Defects in EI Engine and PreToolUse Write Guard

## 1. Target Action & Affected Canonical Files
- **Action:** `Update`
- **Target Canonical Path(s):**
  - `scripts/hooks/write-guard.mjs`
  - `scripts/ei/extractors.mjs`
  - `scripts/ei/validate.mjs`
  - `scripts/test-home-system.mjs` (regression test for global secret scanning)
  - `scripts/test-ei-system.mjs` (regression tests for `FOLLOWED_BY`, single-line SQL DDL, and comment-stripped API contract check)

## 2. Rationale & Generalization Check
- **Why Needed:** Adversarial battle testing on commit `42a02f9` reproduced four high/medium correctness defects:
  1. **H-03 (`write-guard.mjs`):** `SECRET_PATTERNS` runs only when `isUnderHome(target)` is true; writes of raw tokens (e.g., `sk-...`) to any external project repo return `{}` (allowed).
  2. **H-01 (`extractors.mjs:664`):** `FOLLOWED_BY` edges are emitted backwards (`from: tr.to, to: tr.from`), so `STEP-DRAFT -> STEP-APPROVE` becomes `STEP-APPROVE -FOLLOWED_BY-> STEP-DRAFT`.
  3. **M-01 (`extractors.mjs:117`):** `extractSql` splits `CREATE TABLE` bodies strictly on `\r?\n`, silently dropping all columns on single-line DDL statements (`CREATE TABLE t (id INT, total NUMERIC);`), causing false `MISSING_SOURCE_OF_TRUTH_TARGET` errors.
  4. **H-02 (`validate.mjs:550-566`):** `API_CONTRACT_MISSING_FIELD` uses raw `src.includes(field)` substring matching, so a removed field mentioned only inside a comment passes `ei validate` with `exit 0`.
- **Project-Specific Assumptions Removed:** All findings are generalized to the Home Repo hooks and `.ei/` engine; no project secrets or proprietary business rules are referenced.
- **Duplicate / Conflict Check:** Checked `11-change-management/archive/` (`PROP-2026-001`, `PROP-2026-002`) and `11-change-management/proposals/` (empty). No overlapping open proposal exists.
- **Out of Scope (deferred to F.2 follow-up):** `test-witness.mjs` lint-clearing behavior (`H-04`), `context-monitor.mjs` dead `isContainerRoot()` / Track 0 nagging (`M-02`), Prisma ORM extraction (`M-03`), and `STD-EI-001` / `projects.yaml` reconciliation (`M-04`).

## 3. Proposed Content / Diff

### 3.1 `scripts/hooks/write-guard.mjs` — Enforce secret scanning on all `write_file`/`edit_file` calls
Move the `SECRET_PATTERNS` loop above `if (isUnderHome(target))`:

```js
if (name === 'write_file' || name === 'edit_file') {
  const target = normalizePath(args.Path);
  const body = collectWriteText(args);

  for (const pat of SECRET_PATTERNS) {
    if (pat.test(body)) {
      process.stdout.write(JSON.stringify({
        decision: 'deny',
        reason: 'Blocked: potential secret/token pattern detected in file write.',
      }));
      return;
    }
  }

  if (isUnderHome(target) && !isUnderProposals(target)) {
    process.stdout.write(JSON.stringify({
      decision: 'ask',
      reason: 'Canonical Home Repository files require explicit human approval. Draft proposals in 11-change-management/proposals/ instead.',
    }));
    return;
  }
}
```

### 3.2 `scripts/ei/extractors.mjs` — Fix `FOLLOWED_BY` edge direction (`line 664`)
Change:
```js
edges.push(makeEdge({ from: tr.to, to: tr.from, type: 'FOLLOWED_BY', ... }));
```
To:
```js
edges.push(makeEdge({ from: tr.from, to: tr.to, type: 'FOLLOWED_BY', ... }));
```

### 3.3 `scripts/ei/extractors.mjs` — Parse single-line SQL DDL column definitions (`line 117`)
Add a tiny helper `splitSqlDefinitions(body)` that splits on top-level commas (tracking parenthesis depth and single/double quotes) instead of `body.split(/\r?\n/)`:

```js
function splitSqlDefinitions(body) {
  const parts = [];
  let cur = '';
  let depth = 0;
  let quote = null;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) {
      cur += ch;
      if (ch === quote && body[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}
```
Use `for (const rawLine of splitSqlDefinitions(body))` in `extractSql`.

### 3.4 `scripts/ei/validate.mjs` — Strip comments before `API_CONTRACT_MISSING_FIELD` check
Export `stripComments` from `scripts/ei/extractors.mjs` and call it before checking `required_fields`:

```js
const rawSrc = fs.readFileSync(apiFile, 'utf8');
const src = stripComments(rawSrc, path.extname(apiFile).toLowerCase());
for (const field of contract.required_fields) {
  if (!src.includes(String(field))) {
    // push API_CONTRACT_MISSING_FIELD
  }
}
```

## 4. Verification Plan (After Human Approval)
1. Add regression tests in `scripts/test-home-system.mjs` and `scripts/test-ei-system.mjs` covering all four cases.
2. Run:
   - `node scripts/validate-memory.mjs`
   - `node scripts/build-indexes.mjs --check`
   - `node scripts/self-eval.mjs`
3. Re-run `scratch/run-battle-tests.mjs` and confirm `H-01`, `H-02`, `H-03`, and `M-01` are resolved.

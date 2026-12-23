---
name: mutation-check
description: >-
  Runs diff-scoped mutation testing on changed critical logic, hooks, validators,
  auth guards, or financial calculations to verify tests actually kill injected faults
  rather than producing vacuous green passes.
---

# Diff-Scoped Mutation Check (`E5` Test-Quality Proof)

Line coverage proves code *ran*, not that assertions *checked* it. Inspired by Meta's mutation-guided testing (`ACH`, `arXiv:2501.12862`), inject small targeted faults strictly in **changed critical hunks** inside an isolated temp directory — never mutate the working tree.

## 1. When to Invoke
- New/changed business formulas (finance, commission, payroll, tax).
- Auth/authz checks, tenant isolation, input validators, secret/path guards.
- Parsers, extractors, and governance hooks (`scripts/hooks/`, `scripts/ei/`).
- Skip on pure CSS, copy, docs, or trivial glue.

## 2. Inputs
- `git diff` hunks for changed production/guardrail files.
- Paired test command (`node --test`, `vitest`, `dotnet test`) — or already-installed `stryker`/`mutmut` (never install unapproved packages).

## 3. Procedure
1. Select `3–10` high-value semantic faults strictly on **changed lines**:
   - Invert relational/boolean operator (`<` ↔ `<=`, `===` ↔ `!==`, `&&` ↔ `||`).
   - Drop an auth/ownership/validation guard (`if (...)` → `if (false)`).
   - Alter boundary/rounding/default return value.
   - Skip a side-effect check or revert a known regression fix.
2. Copy target module(s) + test runner config to `fs.mkdtempSync(os.tmpdir())` (delete in `finally`). Confirm mutant target string **actually changed** (fail loudly if pattern did not match — never count an unapplied edit as killed!).
3. Run the targeted test command against each mutant:
   - Non-zero exit code (assertion failure, **not** syntax error) → **`KILLED`**.
   - Exit code `0` → **`SURVIVED`** (test suite is weak or missing coverage!).
   - Timeout / compile error / equivalent transform → classify explicitly as **`INCONCLUSIVE` / `EQUIVALENT`**.

## 4. Output Format
```markdown
| ID | File:Line | Mutation | Exit | Status | Action |
| :--- | :--- | :--- | :-: | :---: | :--- |
| M1 | `path/file.mjs:42` | Drop guard `if (ok)` | 1 | `KILLED` | None |
| M2 | `path/file.mjs:58` | Flip `<` to `<=` | 0 | `SURVIVED` | Add boundary test for equality case |
```

## 5. Pass / Fail / Inconclusive & Limitations
- **`PASS`:** `100%` of non-equivalent critical mutants killed.
- **`FAIL`:** `>= 1` non-equivalent critical mutant survived → return missing-assertion hint to `/qa` or Builder.
- **`INCONCLUSIVE`:** Test harness unavailable, syntax break, or timeout.
- **Limitation:** Equivalent mutants require human judgment; keep mutant count small (`3–10`) per diff to control runtime.

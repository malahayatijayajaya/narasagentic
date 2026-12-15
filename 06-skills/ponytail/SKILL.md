---
name: ponytail
description: >-
  Enforces YAGNI, standard library first, zero bloat, and the 7-step Ladder of Laziness
  in two modes: Build (when writing or planning code) and Review (diff-scoped over-engineering
  and dead-code audit). Never compromises security, ACID integrity, or accessibility.
disable-model-invocation: false
---

# Ponytail — Build Minimalism & Diff Anti-Bloat Review

> *"The best code is the code you never wrote."*

Ponytail operates in two modes across `/fe`, `/be`, and `/qa` without duplicating rules:
- **Build Mode (Default when writing/planning code):** Walk the 7-step Ladder of Laziness before creating any abstraction.
- **Review Mode (Post-implementation diff audit):** Hunt reinvented wheels, dead code, speculative wrappers, and bloated diffs scoped strictly to changed files.

---

## 1. Hard Safety Boundaries: "Lazy, Never Negligent"

Being minimal about solutions **NEVER** permits weakening safety or correctness:
- **Security & Trust Boundaries:** Preserve input sanitization, SQL parameterization, auth/authz checks, and secret masking.
- **Data Integrity & Transactions:** Preserve ACID transactions, foreign keys, and data-loss guards.
- **Accessibility (a11y):** Preserve keyboard navigation, ARIA attributes, and semantic HTML.
- **Public Contracts & Tests:** Never break public signatures or skip verification; tests and execution receipts must stay green.

---

## 2. Build Mode — The Ladder of Laziness (7-Step Decision Hierarchy)

Evaluate from top to bottom and **stop at the highest rung that solves the problem**:
1. **YAGNI:** Is this feature, edge case, or abstraction speculative or unrequested? Skip/delete it.
2. **Reuse:** Does a helper, hook, component, or query already exist in the repo? Reuse it.
3. **Standard Library:** Can built-in language/runtime APIs (`Intl.*`, `Map`, `Set`, `toSorted()`, native string/date/collection APIs) solve it?
4. **Native Platform / Framework:** Can HTML5 (`<dialog>`, `<input type="date">`), modern CSS (`gap`, `clamp()`, `:has()`, `@starting-style`), or React 19 native APIs (`<ViewTransition>`, `use()`) solve it?
5. **Installed Dependency:** Use a package already in `package.json` / `.csproj`. **FORBIDDEN** to add new packages without explicit user approval.
6. **One-Liner / Inline Logic:** Write a clear inline expression instead of a 15-line single-use wrapper.
7. **Minimum Viable Code (Last Resort):** Write the fewest clear lines needed for verified requirements, with plain human-language comments on key lines.

**Operational Intensities:** `lite` (soft reminder), `full` (default strict 7-step check), `ultra` (challenges every new file/boilerplate).

**Build Briefing Summary:**
- **Ladder Rung Used:** e.g. *Rung 2: Reused `formatCurrency()` from `shared/utils`*
- **Code Avoided / Skipped:** e.g. *Skipped custom modal wrapper; used native `<dialog>`*
- **Safety Invariant Verified:** e.g. *Preserved input validation and auth boundary*

---

## 3. Review Mode — Diff-Scoped Over-Engineering Audit

Runs after `/fe` or `/be` implementation and on `/qa` test fixtures. Assume code works functionally and audit **only changed files** (never refactor unrelated legacy code):

1. **Reinvented Wheels:** Custom code duplicating Standard Library, native browser/OS, or installed packages.
2. **Speculative Abstractions:** Single-implementation interfaces, one-class factories, or unused extension hooks.
3. **Unnecessary Wrappers:** Components or helper functions adding zero logic, styling, or clarity.
4. **Premature Configuration:** Unrequested options objects or feature flags not in the PRD/Task Plan.
5. **Bloated Diffs & Unapproved Dependencies:** 50 lines of boilerplate replaceable by 5 standard lines, or unapproved dependencies.

**Methodology:** Read callers and tests first, verify every cut preserves safety/a11y/ACID, and report without lecturing:
```text
[FILE:LINE] What to cut -> Replacement (Saved: ~X lines)
Reason: 1 concise sentence referencing the Ladder of Laziness.
```

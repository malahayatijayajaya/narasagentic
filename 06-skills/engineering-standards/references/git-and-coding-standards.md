# Git, PR Governance & Global Coding Standards

## 1. Git & Pull Request Governance

### Branch Naming
```text
main
feature/<TASK-ID>-<short-description>
fix/<TASK-ID>-<short-description>
refactor/<TASK-ID>-<short-description>
docs/<TASK-ID>-<short-description>
```
Do not introduce a `develop` branch unless the release model genuinely requires staged release branches.

### Workflow Rules
1. Never push directly to protected `main`.
2. Route code and doc changes through feature/fix branches and Pull Requests.
3. Link every PR to its Task ID and state **Objective** and **Scope**.
4. Required tests, linters, and CI checks must pass (`exit code 0`) before merge.
5. **Review policy:** Prefer 1 independent reviewer in multi-person teams; require disciplined self-review + automated verification in solo projects.
6. Changes to security, authorization, database schemas, or global architecture require explicit technical review and user approval.
7. Never merge incomplete work merely because coding finished.

---

## 2. Global Coding Standards (`GLOBAL-CODING-STANDARDS.md`)

Maintain consistent engineering principles across frontend and backend without forcing identical folder layouts across stacks:

1. **Naming Conventions:** Use domain-aligned names (`camelCase` for variables/functions, `PascalCase` for components/classes/types, `UPPER_SNAKE_CASE` for true constants, consistent `kebab-case` or stack-idiomatic file names).
2. **Feature-Based Modular Structure:** Organize code by `src/features/<feature>/`, `src/shared/`, and `src/infrastructure/` with explicit public boundaries (forbid cross-feature internal imports). Keep business logic and security checks authoritative on the backend/domain layer.
3. **Function Design:**
   - Single clear responsibility, shallow nesting (use early returns/guard clauses).
   - Explicit inputs, predictable outputs, minimal hidden side effects.
   - Consistent error handling at system boundaries (never swallow errors silently).
4. **Imports, Exports & Reusability:**
   - Prefer explicit imports over bloated barrel chains that hurt tree-shaking or create circular deps.
   - Follow `ponytail` (*Ladder of Laziness*): reuse existing helpers and standard library before adding abstractions or packages.
5. **Comments & Docstrings:**
   - Document public modules/functions concisely; comment the **non-obvious why**, not the obvious what.
   - Preserve unrelated existing comments and docstrings.
6. **Testing Conventions:**
   - Colocate or mirror tests cleanly under `tests/` (or feature test files) using deterministic **AAA (Arrange, Act, Assert)** structure covering happy path, boundary values, and error paths.

---

## 3. Automated Enforcement

Do not rely solely on AI prompts to enforce style and quality. Configure project tooling early:
- **Formatting & Linting:** Prettier + ESLint (or stack equivalents like Ruff/dotnet format).
- **Type & Static Checks:** TypeScript/static analyzer where applicable.
- **CI Quality Gates:** Run format check, lint, build, and test suite on every PR.

# Global Coding Standards (`docs/01-foundation/shared/GLOBAL-CODING-STANDARDS.md`)

## 1. Naming Conventions
- **Files & Folders:** Feature directories in `kebab-case` (`src/features/user-auth/`); components in `PascalCase`; modules/utilities in stack-consistent `camelCase` or `kebab-case`.
- **Variables & Functions:** `camelCase` with verb-noun names for functions (`calculateInvoiceTotal`, `fetchActiveUsers`) and boolean prefixes (`isValid`, `hasPermission`).
- **Classes, Types & Constants:** `PascalCase` for classes/types/interfaces; `UPPER_SNAKE_CASE` for module-level constants.

## 2. Formatting & Imports
- Enforce automated formatting via Prettier / ESLint (or language equivalent).
- Group imports cleanly: (1) runtime/external packages, (2) internal `shared/` or `infrastructure/`, (3) local feature modules. Avoid deep cross-feature relative imports.

## 3. Function & Module Principles
- Single clear responsibility per function; prefer early returns over deep nesting.
- Explicit inputs and predictable return values; isolate side effects (DB, network, filesystem).
- Apply `ponytail` (*Ladder of Laziness*): reuse existing utilities and standard library before introducing abstractions or packages.

## 4. Error Handling & Comments
- Validate untrusted input at system boundaries; surface typed/consistent errors without leaking stack traces or secrets.
- Write concise docstrings on public APIs/helpers and inline comments explaining **why**, not **what**.

## 5. Testing & Enforcement
- Structure tests with **AAA (Arrange, Act, Assert)** and deterministic fixtures.
- Enforce standards through ESLint, Prettier, type/static checks, CI pipelines, and PR review—not written guidelines alone.

# Architecture Principles — Persistent Context & Memory Architecture

## 1. Core Architectural Direction

This system implements a **Persistent Context & Memory Architecture** grounded in filesystem-first memory research (Zhou et al., 2026; Xu et al., 2025; LangChain, 2026). Interpretability-centered memory organization is treated as an operational design pattern: every directory, metadata field, link, and lifecycle state has an explicit, human-readable purpose.

## 2. Foundational Principles

1. **Filesystem-First:** Ordinary Markdown, YAML frontmatter, deterministic Node.js stdlib scripts, and Git history form the complete memory infrastructure. No vector databases, graph databases, or custom MCP servers are introduced unless measurable scale limitations justify them.
2. **Separation of Concerns:** Three distinct layers cooperate without collapsing into one location:
   - **Platform Adapter (`~/.gemini/config/`):** Thin Antigravity rules, `skills.json`, and `hooks.json`.
   - **Home Repository (`C:\engineering-intelligence-home`):** Canonical global standards, skills, memory, error intelligence, and governance.
   - **Project Repositories:** Source code, tests, PRD/TRD, schemas, and project-specific runtime state.
3. **Single Source of Truth (SoT):** Every rule, standard, skill, or incident lives in one canonical file and is referenced elsewhere by path or ID rather than duplicated.
4. **Provenance-Aware:** Non-trivial knowledge records source project, supporting evidence, creation/update dates, confidence, and approval status.
5. **Progressive Disclosure:** Context enters the model window across 4 explicit levels (`INDEX` -> domain summary -> detailed record -> raw evidence) rather than preloading the entire repository.
6. **Human-Governed Learning:** Discoveries enter `11-change-management/proposals/` first and become canonical memory only after explicit human approval.
7. **Platform Independence:** Knowledge is plain Markdown + YAML + Git so Cursor, VS Code, Claude Code, or future tools can consume it without Antigravity lock-in.
8. **OWASP AISVS Alignment:** Enforce C5 (zero secrets/PII leaks), C9 (human approval gates & prompt-injection resistance), and C10 (least-privilege write separation).

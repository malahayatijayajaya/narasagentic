# AGENTS.md — Conditional Context Router Template (`< 60` lines)

> Replace placeholders (`<...>`) and keep this root router under `~60` lines (`< 1,000` tokens). Offload detailed rules, specs, and schemas into `.agents/` for Just-in-Time (JIT) Progressive Disclosure.

## Identity & Stack
- **Project:** `<Project Name>` (`<PRJ-ID>`)
- **Archetype:** `<Software Codebase | Sequential Pipeline | Knowledge Bundle>`
- **Default Track:** `<Track 0: Fast-Lane | Track 1: Spec-Delta | Track 2: Full System>`
- **Stack:** `<Languages, frameworks, DB, runtime>`

## Hard Invariants (Always Obey)
1. Follow your Home Repository (`~/.gemini/config/AGENTS.md`) governance (HITL approval before schema/contract/destructive changes; AISVS C5/C9/C10).
2. Keep one document function per file (*Catalog*, *Policy*, *Procedure*, or *Record*).
3. Never claim completion without an observed verification receipt (`exit code 0`).

## Conditional Context Routing (JIT Load)

| Task / Scope | Load Only This Path |
| :--- | :--- |
| Architecture & domain rules | `.agents/rules/` |
| Data schemas & API contracts | `.agents/context/` |
| Active feature change (`Track 1`) | `changes/<change-id>/` |
| Pipeline stage execution | `<stage>/CONTEXT.md` |
| Project decisions & ADRs | `.agents/memory/` |

# Verified Project Registry (`08-project-registry`)

Canonical directory of active repositories and workspaces on this workstation. Always verify on-disk existence before assuming a registry path is current.

| ID | Project Name | Local Path | Git / Remote | Stack & Purpose | Instruction Entrypoint | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `PRJ-001` | **Bu Ria (Finance App)** | `C:\backup\Bu Ria` | Git (`dev`), `malahayatijayajaya/finance.git` | Next.js + Express + Supabase (TypeScript) | [frontend/AGENTS.md](file:///C:/backup/Bu%20Ria/frontend/AGENTS.md) | `active` |
| `PRJ-002` | **Sistem Admin Malahayati** | `C:\projects` (+ worktree `C:\projects-staging`) | Git (`main` / `feature/DE-101-template-manifest`) | Windows Desktop / Document Generation | [projects-staging/AGENTS.md](file:///C:/projects-staging/AGENTS.md) *(note: `AGENTS.md` deleted in `C:\projects`)* | `active` |
| `PRJ-003` | **Engineering Academy** | `C:\Engineering Academy` | Git (`main`), `malahayatijayajaya/cracked-engineer.git` | CS/SWE 40-Module Curriculum & Tutor | [AGENTS.md](file:///C:/Engineering%20Academy/AGENTS.md) | `active` |
| `PRJ-004` | **Project PDF** | `C:\Project PDF` | Non-git | HTML/PDF Training & Excel Learning Packs | [AGENTS.md](file:///C:/Project%20PDF/AGENTS.md) | `active` |
| `PRJ-005` | **Remotion** | `C:\Remotion` | Nested `remotion/.git` (no commits) | Multi-account Video Content Production | [AGENTS.md](file:///C:/Remotion/AGENTS.md) | `active` |
| `PRJ-006` | **Jurnal Eren** | `C:\Jurnal Eren` | Non-git | Academic Journal & Peer-Review Workspace | `.agents/skills/` | `active` |
| `PRJ-007` | **Computer Use for Antigravity** | `C:\projects\computer-use-for-antigravity` | Git (`main`), `scyx2611/computer-use-for-antigravity.git` | Windows Desktop MCP Plugin | [README.md](file:///C:/projects/computer-use-for-antigravity/README.md) | `active` |
| `PRJ-008` | **Aplikasi Surat Lokal** | `C:\backup\Extension\aplikasi-surat-lokal` | Non-git | Legacy Local Document Extension | [AGENTS.md](file:///C:/backup/Extension/aplikasi-surat-lokal/AGENTS.md) | `legacy` |
| `PRJ-009` | **Pak Abash** | `C:\backup\Pak Abash` | Git (`main`, 0 commits) | Local Excel/Test Workspace | `README.md` | `active` |

## Known Registry Caveats (Audit 2026-12-15)
- `C:\Engineering%20Academy` is a stray URI-encoded folder holding only `assessments/tier-3-assessment.md` (not a separate project).
- `~/.gemini/config/projects/b57030b3-...json` (`Downloads/files`) points to a deleted directory (`Test-Path: False`).

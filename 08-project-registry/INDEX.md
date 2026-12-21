# Verified Project Registry (`08-project-registry`)

> **Auto-generated from [projects.yaml](projects.yaml)** via `node scripts/build-indexes.mjs`. Edit `projects.yaml` only — do not edit this index manually.

| ID | Project Name | Local Path | Track | `.ei/` | Stack | Entrypoint | Notes / Exceptions | Status |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| `PRJ-001` | **Bu Ria (Finance & Commission System)** | `C:/backup/Bu Ria` | `Track 2` | No | TypeScript, Next.js, Express.js, Supabase | `frontend/AGENTS.md` | Uses TypeScript (project exception to global JS/JSX preference). | `active` |
| `PRJ-002` | **Sistem Admin Malahayati** | `C:/projects` (+ `C:/projects-staging`) | `Track 2` | Yes | Desktop, C#, .NET, DOCX-XML | `AGENTS.md` | Both C:/projects and C:/projects-staging have AGENTS.md and .ei/ initialized. | `active` |
| `PRJ-003` | **Engineering Academy** | `C:/Engineering Academy` | `Knowledge Bundle` | No | Markdown, Node.js, Curriculum | `AGENTS.md` | Personal learner state resides in my-learning/ (gitignored, project-local). | `active` |
| `PRJ-004` | **Project PDF** | `C:/Project PDF` | `Pipeline` | No | HTML, CSS, Node.js, PowerShell | `AGENTS.md` | - | `active` |
| `PRJ-005` | **Remotion Multi-Account Video Studio** | `C:/Remotion` | `Pipeline` | No | Remotion, React, HyperFrames, FFmpeg | `AGENTS.md` | - | `active` |
| `PRJ-006` | **Jurnal Eren** | `C:/Jurnal Eren` | `Knowledge Bundle` | No | Academic, Peer-Review | `.agents/skills/` | - | `active` |
| `PRJ-007` | **Computer Use for Antigravity** | `C:/projects/computer-use-for-antigravity` | `Track 1` | No | MCP, Windows-Native, Node.js | `README.md` | - | `active` |
| `PRJ-008` | **Aplikasi Surat Lokal** | `C:/backup/Extension/aplikasi-surat-lokal` | `Track 0` | No | Extension, Legacy | `AGENTS.md` | - | `legacy` |
| `PRJ-009` | **Pak Abash** | `C:/backup/Pak Abash` | `Track 0` | No | Excel, Local | `README.md` | - | `active` |

## Known Workstation Caveats
- `C:\Engineering%20Academy` is a stray URI-encoded folder from `INC-2026-003` (not a separate project).
- Always verify on-disk existence with `node scripts/validate-memory.mjs` (warns non-blockingly when a registered path is missing or moved).

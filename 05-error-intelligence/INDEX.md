# Error Intelligence Index (`05-error-intelligence`)

Check this index **before** creating a new incident or applying risky platform/tooling changes.

## Active Prevention Rules (`prevention-rules/`)
| ID | Rule | Domain | Applicability | Status |
| :--- | :--- | :--- | :--- | :---: |
| `PREV-001` | [Require Valid YAML Trigger Frontmatter in All `rules/*.md` Files](prevention-rules/PREV-001-require-yaml-trigger-in-rules.md) | `antigravity` | Authoring or auditing `~/.gemini/config/rules/*.md` or `<repo>/.agents/rules/*.md` | `validated` |
| `PREV-002` | [Verify Real Runtime Execution and Use Node/PowerShell for Windows Hooks](prevention-rules/PREV-002-windows-hooks-and-runtime-verification.md) | `windows` | Any `hooks.json` or `mcp_config.json` deployed on Windows | `validated` |
| `PREV-003` | [Decode URI-Encoded Segments Before Filesystem Writes](prevention-rules/PREV-003-decode-uri-paths-before-write.md) | `windows` | Any path derived from Antigravity project JSONs or `file:///` links containing spaces | `validated` |
| `PREV-004` | [Isolate Automated Tests, Logs, and Backups from Live AppData Directories](prevention-rules/PREV-004-isolate-tests-from-live-appdata.md) | `testing` | Any project persisting SQLite/JSON/logs/backups in OS user-profile directories (`%LOCALAPPDATA%`, `%APPDATA%`, `$HOME`) | `validated` |

## Recorded Incidents (`incidents/`)
| ID | Title | Domain | Source Project | Status |
| :--- | :--- | :--- | :--- | :---: |
| `INC-2026-001` | [Antigravity Silently Discards Rules Missing YAML Trigger Frontmatter](incidents/INC-2026-001-silent-rule-discard-missing-frontmatter.md) | `antigravity` | `Sistem Admin Malahayati` | `validated` |
| `INC-2026-002` | [Inactive Graphify MCP Server and Missing Python Runtime on Windows](incidents/INC-2026-002-inactive-mcp-and-missing-python-runtime.md) | `windows` | `workstation-audit-2026-12-15` | `validated` |
| `INC-2026-003` | [URI-Encoded Directory Leak Created C:\Engineering%20Academy](incidents/INC-2026-003-uri-encoded-directory-leak.md) | `windows` | `Engineering Academy` | `validated` |
| `INC-2026-004` | [Automated Unit Test Overwrote Live Production Settings and Hardcoded Backup Path](incidents/INC-2026-004-unit-test-overwrote-production-settings.md) | `testing` | `PRJ-002-PROD` | `validated` |

## Extracted Lessons (`lessons-learned/`)
| ID | Lesson | Domain | Status |
| :--- | :--- | :--- | :---: |
| `LESSON-2026-001` | [Never Assume a Rule or Config File Is Active Simply Because It Exists](lessons-learned/LESSON-2026-001-verify-rule-activation-not-file-existence.md) | `antigravity` | `validated` |
| `LESSON-2026-002` | [Verify Executable Runtimes and Windows Shell Semantics Before Scripting](lessons-learned/LESSON-2026-002-verify-runtime-and-config-entrypoint-on-windows.md) | `windows` | `validated` |
| `LESSON-2026-003` | [Decode File URIs and Prefer Space-Free Root Paths for Automation](lessons-learned/LESSON-2026-003-decode-folder-uri-spaces-on-windows.md) | `windows` | `validated` |
| `LESSON-2026-004` | [Fail Closed on Test Storage Resolution Instead of Defaulting to Production](lessons-learned/LESSON-2026-004-fail-closed-test-storage-isolation.md) | `testing` | `validated` |

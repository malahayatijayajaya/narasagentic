# NarasAgentic — Engineering Intelligence Home (`engineering-intelligence-home`)

Pusat kecerdasan engineering lintas proyek untuk AI coding agent — **filesystem-first**, mudah dibaca manusia, dan tanpa database eksternal.

## Apa Itu NarasAgentic (dan Bukan Apa)

- **NarasAgentic ADALAH:** Kumpulan standar engineering, skill reusable, memori kesalahan masa lalu (*error intelligence*), registri proyek, dan mesin ontologi/validasi (`scripts/ei/`).
- **NarasAgentic BUKAN:** Tempat menyimpan source code semua aplikasi, aturan bisnis spesifik perusahaan, atau database graph/vector raksasa. Setiap proyek tetap menyimpan kodenya, dokumentasi bisnisnya, dan `.ei/` miliknya sendiri.

## Mulai dari Sini (Peta Navigasi Cepat)

| Kamu ingin... | Buka file ini |
| :--- | :--- |
| Mengerti aturan batas Home Repo vs Project Repo | [00-governance/repository-boundaries.md](00-governance/repository-boundaries.md) |
| Melihat cara kerja `Track 0 / 1 / 2` (adaptif) | [01-agent-instructions/core/global-protocol.md](01-agent-instructions/core/global-protocol.md) |
| Melihat standar koding, docs, backend, frontend, QA | [02-engineering-standards/INDEX.md](02-engineering-standards/INDEX.md) |
| Mencari daftar semua proyek yang terdaftar | [08-project-registry/INDEX.md](08-project-registry/INDEX.md) *(dari [projects.yaml](08-project-registry/projects.yaml))* |
| Melihat error yang pernah terjadi & aturan pencegahannya | [05-error-intelligence/INDEX.md](05-error-intelligence/INDEX.md) |
| Melihat daftar 21 skill reusable agen | [04-memory/procedural/README.md](04-memory/procedural/README.md) |
| Mengerti cara memakai mesin `.ei/` (ontologi & graph) | [06-skills/engineering-intelligence/SKILL.md](06-skills/engineering-intelligence/SKILL.md) |

## Glosarium Praktis (Analogi Sehari-Hari)

| Istilah Teknis | Analogi Sederhana | Contoh Nyata |
| :--- | :--- | :--- |
| **`Track 0 / 1 / 2`** | Ukuran proyek (kecil / sedang / kompleks) | Kalkulator sederhana cukup `README` + test (`Track 0`); sistem keuangan multi-modul pakai `docs/` + `.ei/` (`Track 2`). |
| **Ontology (`.ei/ontology/`)** | **Kamus data & aturan bisnis resmi** | Seperti *data dictionary* di analytics: memastikan arti *"omzet bersih"* sama di semua kode dan laporan. |
| **Knowledge Graph (`.ei/graph/`)** | **Peta relasi / *lineage*** | Menjawab *"kalau tabel ini berubah, API, fitur, dan test mana saja yang ikut terdampak?"* |
| **`intended` / `actual` / `verified`** | **Rencana vs Realita vs Bukti Uji** | Rencana = aturan bisnis manusia; Realita = kode aktual; Bukti Uji = hasil test. Agen dilarang diam-diam mengubah *Rencana* agar cocok dengan bug di *Realita*. |

## Peta Direktori & Siapa yang Boleh Mengubahnya

| Direktori | Fungsi | Kepemilikan / Status |
| :--- | :--- | :--- |
| [00-governance/](00-governance/architecture-principles.md) | Prinsip arsitektur, siklus memori, batas repo | Human-maintained (wajib approval) |
| [01-agent-instructions/](01-agent-instructions/core/global-protocol.md) | Protokol agen & batas persona (`/pm`, `/fe`, `/be`, `/qa`) | Human-maintained (wajib approval) |
| [02-engineering-standards/](02-engineering-standards/INDEX.md) | Standar engineering lintas proyek (`STD-*`) | Human-maintained (wajib approval) |
| [03-knowledge-base/](03-knowledge-base/INDEX.md) | Pola arsitektur reusable lintas proyek (`PAT-*`) | Human-maintained (wajib approval) |
| [04-memory/](04-memory/INDEX.md) | Katalog memori deklaratif, prosedural, episodik | `INDEX.md` **auto-generated** |
| [05-error-intelligence/](05-error-intelligence/INDEX.md) | Incident, RCA, lesson, dan prevention rule | `INDEX.md` **auto-generated** |
| [06-skills/](06-skills/memory-steward/SKILL.md) | 21 skill reusable (internal & kurasi eksternal) | Human-maintained (wajib approval) |
| [07-templates/](07-templates/project-docs/agents-router-template.md) | **Single SoT** template dokumen proyek & skema JSON `.ei/` | Human-maintained (wajib approval) |
| [08-project-registry/](08-project-registry/INDEX.md) | Daftar proyek lokal (`projects.yaml` = Single SoT) | `INDEX.md` **auto-generated** |
| [09-context-engine/](09-context-engine/retrieval-policy.md) | Aturan pengambilan konteks hemat token (`<= 8k`) | Human-maintained (wajib approval) |
| [10-evaluation/](10-evaluation/baseline-validation-report.md) | Laporan validasi & evaluasi berkala | Evidence-based reports |
| [11-change-management/](11-change-management/changelog.md) | `proposals/` (staging agen), `changelog.md`, `archive/` | **Agent boleh draf** di `proposals/` |
| [scripts/](scripts/validate-memory.mjs) | Validator, index builder, hooks, & mesin `scripts/ei/` (Node `v24+`) | Human-maintained (wajib approval) |

## Cara Kerja 80/20 & Prioritas Saat Bentrok

- **Default Loop:** `Orient (INDEX / ei retrieve + impact) → Check Unknowns → Build & Test → Sync (ei update + render-docs + validate) → Report`.
- **80% Otomatis:** agen membaca konteks, menguji perubahan (maks 3 percobaan), menyinkronkan `.ei/` + `docs/ontology/`, dan mencatat milestone.
- **20% Wajib Manusia:** aturan bisnis yang `unknown`/ambigu, konflik `intended` vs `actual`, perubahan `PRD`/`TRD`/skema DB/API, dependency baru, operasi destruktif, dan promosi ke Home Repo.
- **Urutan Kebenaran (Tertinggi → Terendah):** `Safety/AISVS` > `Approved Business Intent (intended)` > `Explicit Project Overrides` > `Observed Code & Tests (actual/verified)` > `Unverified AI Inferences`.

## Menambah & Merawat Proyek

1. **Proyek sederhana (`Track 0`):** Cukup `README.md`, kode, dan test dasar. Tambahkan entri di `08-project-registry/projects.yaml` dengan `track: Track 0` dan `ei_enabled: false`. **Tidak perlu `.ei/`.**
2. **Proyek sedang (`Track 1`) / kompleks (`Track 2`):**
   ```powershell
   node C:\engineering-intelligence-home\scripts\scaffold-project-context.mjs --project "<dir>" --apply --init-ei
   ```
   Pada `Track 2` (uang, auth, approval, multi-modul), jalankan `ei validate --strict` sebelum sign-off milestone.
3. **Merawat Home Repo (setelah perubahan yang disetujui):**
   ```powershell
   node C:\engineering-intelligence-home\scripts\build-indexes.mjs
   node C:\engineering-intelligence-home\scripts\validate-memory.mjs
   node C:\engineering-intelligence-home\scripts\self-eval.mjs
   ```

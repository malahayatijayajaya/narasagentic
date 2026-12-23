<p align="center">
  <img src="assets/banner.svg" alt="NarasAgentic — Engineering Intelligence Home" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-v24%2B%20stdlib-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js v24+ stdlib" />
  <img src="https://img.shields.io/badge/Standard-STD--EI--001-38bdf8?style=flat-square" alt="STD-EI-001" />
  <img src="https://img.shields.io/badge/Architecture-File%20Structure%20as%20Agent-6366f1?style=flat-square" alt="File Structure as Agent Architecture" />
  <img src="https://img.shields.io/badge/Verification-Dual%20Auditors-10b981?style=flat-square" alt="Dual Auditors" />
  <img src="https://img.shields.io/badge/Skills-24%20Canonical-f59e0b?style=flat-square" alt="24 Skills" />
  <img src="https://img.shields.io/badge/Security-AISVS%20C5%2FC9%2FC10-ef4444?style=flat-square" alt="AISVS C5/C9/C10" />
</p>

# NarasAgentic (`engineering-intelligence-home`)

Home Repo terpusat untuk bekerja dengan AI coding agent lintas proyek tanpa harus mengulang aturan, struktur, dan definisi bisnis di setiap sesi baru.

Semuanya berupa file biasa (Markdown, JSON, YAML) dan skrip Node.js `v24+` standar **tanpa dependency eksternal**. Mudah dibaca manusia, mudah dilacak di Git, dan langsung menjadi arsitektur kerja bagi agen.

---

## Kenapa repo ini ada (dan apa kelebihannya)

Saat memakai AI di beberapa proyek sekaligus, masalah yang paling sering muncul selalu sama: agen mengarang aturan bisnis sendiri, mencampur kebiasaan proyek lama, mengklaim pekerjaan selesai padahal belum benar-benar dites, atau mengubah file penting tanpa izin.

Repo ini menyelesaikan itu dengan memisahkan dua lapisan:

1. **Home Repo (`engineering-intelligence-home`)** menyimpan aturan kerja lintas proyek, standar, 24 skill, catatan insiden/pelajaran, daftar proyek lokal, mesin Ontology/Knowledge Graph (`scripts/ei/`), dan penjaga otomatisnya (`scripts/hooks/`).
2. **Setiap proyek** tetap menyimpan kodenya sendiri, dokumen bisnisnya sendiri (`docs/`), dan konteks terstrukturnya sendiri (`<repo>/.ei/` + `docs/ontology/` saat dibutuhkan).

### Keunggulan utama

- **File Structure as Agent Architecture:** Agen tidak diberi prompt raksasa yang diulang-ulang. Folder `00..11`, daftar isi `INDEX.md`, dan `<repo>/.ei/` langsung berfungsi sebagai arsitektur memori, retrieval bertahap (*progressive retrieval*), dan batas wewenang.
- **Ontology & Knowledge Graph (`STD-EI-001`):** Istilah bisnis (`ONT-*`), aturan (`RULE-*`), alur kerja (`WF-*`), database, API, dan tes dihubungkan dalam graf lokal per proyek—sangat berguna untuk fitur CRUD, business logic, dan relasi database yang kompleks.
- **Three-Behavior Separation:** Memisahkan secara tegas `intended` (aturan bisnis yang disetujui), `actual` (kode/skema yang terpasang), dan `verified` (bukti tes yang lulus). Celah di antara ketiganya wajib dilaporkan, bukan disembunyikan.
- **Zero-Assumption & Evidence-Only (`E0–E5`):** Hal yang belum jelas ditandai `unknown` dan ditanyakan ke manusia. Klaim selesai wajib didukung tes yang benar-benar dijalankan (`exit 0` setelah edit terakhir).
- **Write-Gate & Governed Memory:** Agen tidak boleh diam-diam mengubah aturan inti di `00..10` atau `scripts/`. Usulan perbaikan harus ditaruh di `11-change-management/proposals/` dan menunggu persetujuan manusia.
- **Zero External Dependency:** Mesin `scripts/ei/` berjalan murni di atas Node.js `v24+` stdlib.

---

## Ontology & Knowledge Graph (`STD-EI-001`)

Proyek yang memiliki relasi data, aturan status, hak akses, uang, atau multi-modul memakai **Four-Document Model** agar manusia dan AI berbagi sumber kebenaran yang sama tanpa perawatan ganda:

| Untuk siapa | SDLC Tradisional | Ontology & Knowledge Graph |
| :--- | :--- | :--- |
| **Manusia** | `docs/` (`PRD`, `TRD`, `SYSTEM-ARCHITECTURE`, `DATABASE-DESIGN`, `API-DESIGN`, `ADR`, `LOG.md`) | `docs/ontology/*.md` + diagram Mermaid (di-generate otomatis lewat `ei render-docs`) |
| **AI & CI** | `AGENTS.md` tipis (`< 60` baris) + `changes/<id>/` | `<repo>/.ei/` (`ontology/*.json`, `workflows/*.json`, `graph/{nodes,edges}.jsonl`, `baseline/snapshot.json`, `cache/index.json`) |

```mermaid
flowchart LR
  D["docs/ (narasi & ADR)"] --> EI["<repo>/.ei/ (ONT-*, RULE-*, WF-*, graph)"]
  C["Kode, DB & Tes"] --> EI
  EI -->|"ei retrieve / ei impact"| A["AI Agent (konteks minimal)"]
  EI -->|"ei render-docs"| H["docs/ontology/*.md + Mermaid"]
  EI -->|"ei validate (--strict)"| V["Cek integritas & drift"]
```

**Kemampuan mesin `scripts/ei/cli.mjs`:**

| Perintah | Fungsi |
| :--- | :--- |
| `ei init --project "<repo>"` | Memulai atau mengaudit `.ei/` terisolasi + membuat laporan awal |
| `ei retrieve "<konsep>" --project "<repo>"` | Mengambil konteks minimal yang terhubung (BM25 + exact ID + graf) |
| `ei impact "<id\|path>" --project "<repo>"` | Analisis dampak 1–3 hop ke DB, API, layanan, UI, alur, dan tes |
| `ei path "<fromId>" "<toId>" --project "<repo>"` | Melacak jalur dari konsep bisnis sampai implementasi teknis |
| `ei validate --project "<repo>"` | Validasi 6 dimensi integritas (`--strict` untuk CI / Track 2) |
| `ei update --project "<repo>"` | Pembaruan inkremental berbasis hash setelah kode/dokumen berubah |
| `ei render-docs --project "<repo>"` | Merender dokumentasi manusia `docs/ontology/*.md` + Mermaid |

> **Isolasi ketat:** Home Repo hanya menyimpan standar dan mesinnya. Data bisnis, skema, dan graf setiap proyek selalu hidup di `<repo>/.ei/` masing-masing dengan `project_id` yang cocok.

---

## Peran & Dual Auditors

Supaya pekerjaan tidak menumpuk di satu agen yang menilai dirinya sendiri, peran dibagi tegas:

- **Perencana (`/pm`):** Merapikan kebutuhan, batasan, dan urutan kerja sebelum kode ditulis.
- **Pembangun (`/fe` dan `/be`):** Mengerjakan tampilan atau logika server/database sesuai ruang lingkup yang disetujui.
- **Pemeriksa kualitas (`/qa`):** Menyiapkan skenario tes, mencari celah, dan mencatat temuan tanpa mengubah kode aplikasi.
- **Dual Independent Auditors:**
  - **Auditor Proyek (`verifier`):** Memeriksa hasil kerja proyek langsung dari diff kode, `SPEC-CONTRACT` yang dikunci, dan bukti tes nyata—bukan dari narasi agen pembuat.
  - **Auditor Home Repo (`home-auditor`):** Memeriksa kesehatan pabrik kerjanya sendiri: kejelasan alur, aturan basi/dobel, pemasangan hook, dan kesesuaian model/skrip.

---

## Skala kerja adaptif

Tidak semua proyek diperlakukan sama:

| Track | Kapan dipakai | Kebijakan `.ei/` & Verifikasi |
| :--- | :--- | :--- |
| **Track 0** | Tugas kecil/hotfix (1–2 file, risiko rendah) | Skip `.ei/`; pengecekan ringan + bukti tes (`E3`) |
| **Track 1** | Fitur menengah di repo yang sudah ada | `.ei/` opsional/disarankan; `SPEC-CONTRACT` + bukti `E3–E4` |
| **Track 2** | Proyek baru, multi-modul, atau menyentuh uang/auth/DB/API | `.ei/` **wajib** + `ei validate --strict`; `verifier` independen + `mutation-check` (`E5`) |

---

## File Structure as Agent Architecture

| Folder | Perannya dalam arsitektur agen |
| :--- | :--- |
| [00-governance/](00-governance/architecture-principles.md) | Batas kepemilikan Home Repo vs proyek dan aturan perubahan memori |
| [01-agent-instructions/](01-agent-instructions/core/global-protocol.md) | Protokol utama agen, hierarki prioritas, dan pembagian persona |
| [02-engineering-standards/](02-engineering-standards/INDEX.md) | Standar dokumentasi, backend, frontend, QA, keamanan, dan `STD-EI-001` |
| [03-knowledge-base/](03-knowledge-base/INDEX.md) | Pola kerja lintas proyek yang sudah tervalidasi |
| [04-memory/](04-memory/INDEX.md) | Memori lintas sesi (deklaratif, episodik, prosedural) |
| [05-error-intelligence/](05-error-intelligence/INDEX.md) | Catatan insiden, pelajaran, dan aturan pencegahan agar error tidak terulang |
| [06-skills/](06-skills/memory-steward/SKILL.md) | 24 skill kanonik siap pakai (`backend-engineering`, `design-engineering`, `engineering-intelligence`, `claude-security`, `verification-contract`, `mutation-check`, `verify-app`, `ponytail`, dll.) |
| [07-templates/](07-templates/project-docs/agents-router-template.md) | Template dokumen proyek, insiden, proposal, dan konfigurasi `.ei/` |
| [08-project-registry/](08-project-registry/INDEX.md) | Daftar proyek lokal dan pengecualian stack (sumber utama: [projects.yaml](08-project-registry/projects.yaml)) |
| [09-context-engine/](09-context-engine/retrieval-policy.md) | Kebijakan *progressive retrieval* (`INDEX.md` Level 1 → Level 2–4) |
| [10-evaluation/](10-evaluation/baseline-validation-report.md) | Laporan validasi dan evaluasi berkala |
| [11-change-management/](11-change-management/changelog.md) | Kotak draf usulan perubahan (`proposals/`), arsip, dan changelog |
| [scripts/](scripts/validate-memory.mjs) | Mesin `ei/`, satpam otomatis `hooks/`, audit `qa/`, dan pengelola index |
| [assets/](assets/banner.svg) | Aset visual repository |

---

## Cara pakai sehari-hari

1. **Siapkan proyek baru (Track 1–2):** buat kerangka `AGENTS.md` tipis dan peta `.ei/` sejak awal:

   ```powershell
   node C:\engineering-intelligence-home\scripts\scaffold-project-context.mjs --project "<folder-proyek>" --apply --init-ei
   ```

2. **Sebelum ubah kode di proyek ber-`.ei/`:** jalankan `ei retrieve` dan `ei impact` untuk melihat aturan bisnis dan dampak ke DB/API/tes.
3. **Setelah perubahan selesai:** jalankan `ei update`, `ei render-docs`, dan `ei validate` (tambahkan `--strict` untuk Track 2), lalu serahkan ke `verifier` independen bila masuk Track 1–2 berisiko tinggi.
4. **Untuk mengubah aturan Home Repo:** taruh draf di `11-change-management/proposals/` dan tunggu persetujuan manusia.

---

## Perawatan singkat

```powershell
node scripts/build-indexes.mjs --check   # Cek index masih sinkron
node scripts/validate-memory.mjs         # Validasi struktur & metadata memori
node scripts/qa/audit-home.mjs           # Audit kesehatan Home Repo
node scripts/qa/assess-qa.mjs --file <profil.json>   # Tentukan kedalaman QA proyek
```

Aturan lengkapnya ada di [01-agent-instructions/core/global-protocol.md](01-agent-instructions/core/global-protocol.md) dan [02-engineering-standards/engineering-intelligence-standard.md](02-engineering-standards/engineering-intelligence-standard.md).

# NarasAgentic

Saya membangun repo ini supaya bisa bekerja dengan AI coding agent tanpa harus menjelaskan ulang aturan, struktur, dan definisi bisnis setiap kali membuka sesi baru.

Semua disimpan sebagai file biasa (Markdown, JSON, YAML) dan skrip Node.js standar. Mudah dibuka di editor, gampang dilacak di Git, dan langsung bisa dibaca manusia maupun agen.

## Kenapa saya bikin ini

Saat mengerjakan beberapa proyek sekaligus dengan bantuan AI, masalah yang paling sering muncul itu sederhana: agen suka mengarang ulang arti kolom database, mencampur kebiasaan dari proyek lama, atau langsung mengedit file penting tanpa bertanya.

Di sini saya pisahkan dua hal yang paling penting:

1. **Repo ini (`engineering-intelligence-home`)** menyimpan standar kerja lintas proyek, skill reusable, catatan error yang pernah kejadian, daftar proyek lokal, dan skrip validasi di `scripts/`.
2. **Setiap repo proyek** tetap menyimpan kodenya sendiri, dokumentasi bisnisnya, dan folder `.ei/` miliknya sendiri (kamus entitas dan alur kerja yang nyambung langsung ke skema database).

Dengan cara itu, definisi bisnis seperti *"omzet bersih"* atau *"status invoice"* punya satu tempat yang jelas dan tidak mudah berubah diam-diam.

## Isi repo ini

| Folder | Isinya |
| :--- | :--- |
| [00-governance/](00-governance/architecture-principles.md) | Batas kepemilikan antara Home Repo dan repo proyek, plus aturan perubahan memori |
| [01-agent-instructions/](01-agent-instructions/core/global-protocol.md) | Protokol kerja agen, pembagian skala `Track 0 / 1 / 2`, dan batas peran (`/pm`, `/fe`, `/be`, `/qa`) |
| [02-engineering-standards/](02-engineering-standards/INDEX.md) | Standar dokumentasi, backend, frontend, QA, dan standar `.ei/` |
| [03-knowledge-base/](03-knowledge-base/INDEX.md) | Pola arsitektur yang sudah terbukti bisa dipakai ulang |
| [04-memory/](04-memory/INDEX.md) | Catatan konteks lintas sesi (`INDEX.md` dibuat otomatis) |
| [05-error-intelligence/](05-error-intelligence/INDEX.md) | Daftar insiden yang pernah terjadi, penyebabnya, dan aturan pencegahannya |
| [06-skills/](06-skills/memory-steward/SKILL.md) | Kumpulan skill siap pakai untuk agen |
| [07-templates/](07-templates/project-docs/agents-router-template.md) | Template dokumen proyek dan skema JSON untuk `.ei/` |
| [08-project-registry/](08-project-registry/INDEX.md) | Daftar proyek lokal, sumber utamanya di [projects.yaml](08-project-registry/projects.yaml) |
| [09-context-engine/](09-context-engine/retrieval-policy.md) | Aturan pengambilan konteks supaya hemat token |
| [10-evaluation/](10-evaluation/baseline-validation-report.md) | Catatan evaluasi berkala |
| [11-change-management/](11-change-management/changelog.md) | Ruang draf proposal agen (`proposals/`) sebelum disetujui manusia |
| [scripts/](scripts/validate-memory.mjs) | Validator, pembuat index, hook pengaman, dan mesin `scripts/ei/` (Node.js `v24+`) |

## Cara pakainya sehari-hari

Skala pengamanannya mengikuti ukuran pekerjaan:

- **Proyek kecil atau skrip sederhana (`Track 0`):** Cukup `README.md`, kode, dan tes biasa. Tidak perlu folder `.ei/`.
- **Proyek sedang atau kompleks (`Track 1` / `Track 2`):** Jalankan onboarding supaya proyek punya router `AGENTS.md` tipis dan peta `.ei/` yang terhubung ke skema database:

  ```powershell
  node C:\engineering-intelligence-home\scripts\scaffold-project-context.mjs --project "<folder-proyek>" --apply --init-ei
  ```

Setelah itu, alur kerjanya singkat saja: agen membaca index atau konteks relevan dari `.ei/`, menanyakan hal yang masih ambigu sebelum menyentuh skema atau aturan bisnis, mengerjakan bagian yang sudah disetujui, lalu menjalankan pengecekan.

File definisi bisnis di `.ei/ontology/*.json`, alur kerja di `.ei/workflows/*.json`, dan seluruh isi utama repo ini dijaga oleh hook `write-guard`. Agen boleh menyiapkan draf di `11-change-management/proposals/`, tapi untuk mengubah definisi resmi selalu wajib minta konfirmasi manusia dulu.

## Perawatan rutin

Setiap kali ada perubahan yang sudah disetujui di repo ini, cukup jalankan:

```powershell
node scripts/build-indexes.mjs
node scripts/validate-memory.mjs
node scripts/test-home-system.mjs
node scripts/test-ei-system.mjs
```

Kalau ingin tahu aturan lengkap tentang batas peran agen dan prioritas saat terjadi konflik instruksi, mulai dari [01-agent-instructions/core/global-protocol.md](01-agent-instructions/core/global-protocol.md) dan [06-skills/engineering-intelligence/SKILL.md](06-skills/engineering-intelligence/SKILL.md).

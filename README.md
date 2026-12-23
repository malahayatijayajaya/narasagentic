# NarasAgentic

Saya membuat repo ini supaya bisa bekerja dengan AI coding agent tanpa harus mengulang aturan, struktur, dan definisi bisnis setiap kali membuka sesi baru.

Semua isinya file biasa (Markdown, JSON, YAML) dan skrip ringan. Gampang dibuka di editor, gampang dilacak di Git, dan mudah dibaca manusia maupun agen.

## Kenapa repo ini ada

Saat mengerjakan beberapa proyek sekaligus dengan bantuan AI, masalah yang paling sering muncul itu sederhana: agen suka mengarang aturan sendiri, mencampur kebiasaan proyek lama, mengklaim pekerjaan beres padahal belum benar-benar dicek, atau mengubah file penting tanpa izin.

Repo ini memisahkan dua hal supaya tetap rapi:

1. **Home Repo (`narasagentic`)** menyimpan aturan kerja lintas proyek, daftar skill, catatan kesalahan yang pernah terjadi, dan penjaga otomatisnya.
2. **Setiap proyek** tetap menyimpan kodenya sendiri, catatan bisnisnya sendiri, dan konteksnya sendiri (`.ei/` kalau proyeknya cukup besar atau sensitif).

## Peran di dalamnya

Supaya pekerjaan tidak menumpuk di satu agen yang menilai dirinya sendiri, tugasnya dibagi jelas:

- **Perencana (`/pm`)** merapikan kebutuhan, batasan, dan urutan kerja sebelum kode ditulis.
- **Pembangun (`/fe` dan `/be`)** mengerjakan tampilan atau logika server sesuai ruang lingkup yang disetujui.
- **Pemeriksa kualitas (`/qa`)** menyiapkan skenario pengecekan, mencari celah, dan mencatat temuan tanpa mengubah kode aplikasi.
- **Dua auditor independen:**
  - **Auditor Proyek (`verifier`)** memeriksa hasil kerja proyek langsung dari perubahan kode, aturan yang disepakati, dan bukti jalan sebenarnya—bukan dari cerita agen pembuat.
  - **Auditor Home Repo (`home-auditor`)** memeriksa kesehatan pabrik kerjanya sendiri: apakah alur dan dokumen masih jelas, apakah ada aturan yang basi atau dobel, dan apakah penjaga otomatis masih terpasang rapi.

## Skala kerja yang menyesuaikan kebutuhan

Tidak semua proyek diperlakukan sama:

- **Proyek kecil dan berisiko rendah** cukup memakai pengecekan singkat yang sesuai ukuran.
- **Proyek kecil tapi berisiko tinggi** (misalnya menyentuh uang, login, atau data pribadi) tetap mendapat pemeriksaan ketat. Ukuran kode yang kecil bukan berarti aman untuk dilonggarkan.
- **Proyek sedang sampai besar** mendapat pengecekan lebih menyeluruh sesuai modul, integrasi, tampilan web/desktop, atau data yang dipakai.

Kalau suatu proyek berkembang atau justru disederhanakan, kedalaman pemeriksaannya bisa ikut disesuaikan lagi.

## Isi folder utama

| Folder | Fungsinya |
| :--- | :--- |
| [00-governance/](00-governance/architecture-principles.md) | Batas kepemilikan antara Home Repo dan proyek, plus aturan perubahan |
| [01-agent-instructions/](01-agent-instructions/core/global-protocol.md) | Aturan kerja utama agen dan pembagian peran |
| [02-engineering-standards/](02-engineering-standards/INDEX.md) | Standar dokumentasi, backend, frontend, QA, dan konteks proyek |
| [03-knowledge-base/](03-knowledge-base/INDEX.md) | Pola kerja yang sudah terbukti bisa dipakai ulang |
| [04-memory/](04-memory/INDEX.md) | Catatan fakta penting dan lingkungan kerja lintas sesi |
| [05-error-intelligence/](05-error-intelligence/INDEX.md) | Catatan kesalahan yang pernah kejadian beserta cara mencegahnya |
| [06-skills/](06-skills/memory-steward/SKILL.md) | Kumpulan skill siap pakai untuk agen |
| [07-templates/](07-templates/project-docs/agents-router-template.md) | Template dokumen proyek dan format konteks |
| [08-project-registry/](08-project-registry/INDEX.md) | Contoh kerangka daftar proyek lokal |
| [09-context-engine/](09-context-engine/retrieval-policy.md) | Aturan mengambil informasi secukupnya supaya tidak membebani sesi |
| [10-evaluation/](10-evaluation/baseline-validation-report.md) | Catatan evaluasi berkala |
| [11-change-management/](11-change-management/changelog.md) | Ruang draf usulan perubahan sebelum disetujui manusia |
| [adapter/](adapter/antigravity/AGENTS.md) | Template konfigurasi untuk Antigravity (aturan, subagent, dan hook) |
| [scripts/](scripts/validate-memory.mjs) | Skrip bantu untuk penjagaan, audit Home Repo, penentuan skala QA, dan pengelolaan index |

## Cara pakai sehari-hari

1. **Pasang adapter** sekali di perangkat kamu:

   ```powershell
   node scripts/setup.mjs
   ```

2. **Untuk proyek baru yang sedang atau besar**, siapkan kerangka awalnya supaya agen punya panduan tipis dan peta konteks sejak awal:

   ```powershell
   node scripts/scaffold-project-context.mjs --project "<folder-proyek>" --apply --init-ei
   ```

3. **Sebelum mengerjakan perubahan penting**, sepakati dulu tujuan dan kriteria selesainya.
4. **Setelah perubahan selesai**, agen pembuat menyerahkan hasilnya ke pemeriksa independen. Kalau ada bukti yang belum bisa dicek langsung, agen harus bilang apa adanya—tidak boleh langsung mengaku beres.
5. **Untuk perubahan aturan di Home Repo**, agen cukup menaruh draf di `11-change-management/proposals/` dan menunggu persetujuan manusia. File inti, kontrak yang sudah dikunci, pengecualian QA, dan keputusan rilis dilindungi agar tidak berubah diam-diam.

## Perawatan singkat

Tiga perintah ini yang paling sering dipakai saat merawat repo ini:

- Merapikan index otomatis: `node scripts/build-indexes.mjs`
- Memeriksa kesehatan Home Repo: `node scripts/qa/audit-home.mjs`
- Menentukan kebutuhan pemeriksaan proyek: `node scripts/qa/assess-qa.mjs --file <profil.json>`

Kalau ingin membaca aturan lengkapnya dari awal, mulai dari [01-agent-instructions/core/global-protocol.md](01-agent-instructions/core/global-protocol.md).

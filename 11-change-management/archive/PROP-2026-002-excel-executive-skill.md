---
id: PROP-2026-002
title: "Add Canonical Excel Executive Reporting & Windows COM Skill"
type: proposal
domain: "skills"
scope: "global"
status: archived
confidence: "high"
source_project: "Excel Monthly Recap & Executive Analysis Session (2026-12-19)"
evidence:
  - "Verified end-to-end build of 14-sheet workbook (0 formula errors, 862 records reconciled)"
  - "Live Excel screenshot checks catching Indonesian locale NumberFormat bug, text clipping, and chart focus issues"
  - "Direct user design corrections on whitespace, executive tone, storytelling charts, and entity normalization"
related:
  - "PREV-002"
  - "LESSON-2026-002"
supersedes: null
created_at: 2026-12-19
updated_at: 2026-12-19
approved_by: user
tags:
  - excel
  - spreadsheet
  - data-visualization
  - windows-com
  - locale
  - executive-reporting
---

# Memory Change Proposal: Add Canonical `excel` Skill (`06-skills/excel/SKILL.md`)

## 1. Target Action & Affected Canonical Files
- **Action:** `Create`
- **Target Canonical Path(s):**
  - `C:\engineering-intelligence-home\06-skills\excel\SKILL.md`
  - Optional later registration in `~/.gemini/config/skills.json` (only after approval)
  - Optional row update in `C:\engineering-intelligence-home\04-memory\procedural\README.md`

## 2. Rationale & Generalization Check
- **Why Needed:** `06-skills/` already includes `docx` for Word deliverables, but has no skill covering spreadsheet/Excel reporting, executive visual hierarchy, storytelling-first native charts, or Windows/Indonesian-locale Excel COM and MCP gotchas. Every pitfall below occurred in real execution during the 2026-12-19 session and required manual correction.
- **Project-Specific Assumptions Removed:** All branch names, organization names, client PII, PIC names, record counts, and document serial numbers are stripped. Rules apply to any Excel recap, dashboard, or management analysis workbook on Windows.
- **Duplicate / Conflict Check:** Checked `06-skills/` (20 skills; no `excel` or `spreadsheet` skill exists), `05-error-intelligence/INDEX.md` (`PREV-001`..`003`, no Excel rules), and `04-memory/INDEX.md` (`MEM-001`, no Excel COM facts). Zero conflicts.

## 3. Proposed Content (`C:\engineering-intelligence-home\06-skills\excel\SKILL.md`)

```markdown
---
name: excel
description: >-
  Use this skill whenever creating, reorganizing, styling, analyzing, or auditing
  Microsoft Excel (.xlsx) workbooks, especially management recaps, monthly splits,
  dashboards, and native Excel charts on Windows. Covers human-first layout,
  breathing room, storytelling charts, entity normalization, Indonesian locale
  number formats, Excel COM/PowerShell quirks, and Excel MCP workflow.
  Do NOT use for Word documents (use docx) or standalone web dashboards.
---

# Excel Executive Reporting & Automation

Build Excel workbooks for human eyes first, not raw database dumps. Match the
organization's existing visual style when a template or master sheet exists.

## 1. Match House Style & Protect Source Files
- Never overwrite the user's original source workbook unless explicitly asked; write a clean copy with a descriptive filename.
- Before styling, inspect the source sheet's XML or COM properties (`font`, `fontSize`, exact RGB fills, borders, alignments, `showGridLines`, `freeze_panes`, `columnWidth`, `pageSetup`) and mirror them consistently across data tabs.

## 2. Layout, Whitespace & Visual Hierarchy (Report/Guide Tabs)
- Do **not** jam report, guide, or dashboard tabs (`Panduan`, `Analisis Data`, `Dashboard`) into `A1`.
- Leave **columns `A–B` empty** and **row `1` empty** (plus one empty trailing column on the right). Start content at **`C2`**.
- Turn `DisplayGridlines = false` and set unused cell fills to transparent (`xlNone` / no fill) so only intentional tables and cards carry borders.
- Keep a consistent spacing rhythm:
  - **2 spacer rows** between major numbered sections.
  - **1 spacer row** between table, chart, and takeaway box.
  - **1 spacer row** between individual summary/conclusion cards.
- Add comfortable row-height padding on wrapped text boxes, headers, and total rows so text never touches borders.

## 3. Executive Content Rules (Two-Audience Separation)
- Keep technical cleaning logs, source anomalies, typo codes, column-by-column manuals, and statistical jargon (`Pearson r`, `Cramer's V`, `chi-sq`, `df`) **out** of executive guide/analysis sheets unless explicitly requested.
- Never silently delete source records that contain anomalies or typos; preserve them in the raw/monthly data tabs.
- Translate raw ratios that management may misread into plain operational/productivity metrics (e.g., `Hari Aktif`, `Rata-rata/Hari`, `Kepadatan`: `Paling Padat` / `Padat` / `Normal` / `Sepi`).
- When the user asks for findings/conclusions without action items, write a facts-only `Kesimpulan` section — do not invent unsolicited "Saran Tindak Lanjut" tasks.
- Elevate key statements out of small grey paragraphs into **big scannable callout cards** (contrasting bold header strip + concise body) and bold **`Poin Utama`** boxes with a thick left accent border beneath each chart.

## 4. Storytelling-First Native Charts
- Use **action titles** that state the finding directly (e.g., *"Sabtu dan Senin paling padat: 4,8 dan 4,1/hari"*, not *"Jumlah per Hari"*).
- Use **preattentive color contrast** so the main point reads before the caption:
  - Dark primary accent (e.g., `#38761D`) for focal bars, core contributors, or peak points.
  - Warm contrast accent (e.g., `#E69138`) for troughs, outliers, secondary series, or inactive items.
  - Muted tint or neutral gray (`#C6E0B4` / `#C8CDC6`) for background context.
- Pad charts inside their cell bounds (`+4 px`) so chart borders never crowd neighboring tables or titles.

## 5. Data Hygiene & Formula Integrity
- **Ambiguous entity names:** Ask the user before merging partial names (e.g., first-name-only rows). Once confirmed, standardize across **all** raw/monthly sheets so tabs and summaries stay 100% consistent.
- **Leading zeros (phone/ID columns):** Format target columns as Text (`@`) *before* writing values, and prefix `'` in JSON imports.
- **Calendar-accurate weekly buckets:** For Monday–Sunday weeks inside a month, use `IF(WEEKDAY(d,2)=7,0,7-WEEKDAY(d,2))` (never `7`, which creates an 8-day week) and include **`Minggu 6`** so months starting on Sat/Sun reconcile completely.
- Cross-link summary tabs (`Panduan`, `Analisis Data`, prior-month `Bulan Lalu`) with live formulas instead of hard-coded totals.

## 6. Windows / Indonesian Locale COM & Excel MCP Gotchas
- **Regional separators:** On Indonesian Windows (`dec=','`, `tho='.'`), assigning US codes (`#,##0`, `0.0%`) via COM `.NumberFormat` renders broken values like `862,0`. Detect `$excel.International(3)` and use **`.NumberFormatLocal`** (`#.##0`, `0,0`, `0,00`, `0,0%`), plus matching separators inside `TEXT(...)` and chart `DataLabels().NumberFormatLocal`.
- **PowerShell 5.1 Excel COM quirks:**
  - `PageSetup.FitToPagesTall` rejects `0`; pass `$false`, and wrap `PageSetup` in `try/catch` for virtual printers.
  - Avoid setting `$excel.CutCopyMode` (`XlCutCopyMode` cast error).
  - Avoid `.Cells.Item(r,c).Value2 = $int` after string calls on the same callsite (PS 5.1 caches `String` overload); write integers via `.Formula = "$int"`.
  - When writing complex Python/Node inline checks in PowerShell 5.1, put scripts in `scratch/` files instead of heavily escaped one-liners.
- **Excel MCP quirks:**
  - `sheet.create` inserts at index 1 and rejects `afterSheet`; reorder tabs with `sheet.move` (`beforeSheet`).
  - `range.copy` rejects merged ranges; use `values_file` for bulk unmerged data loads and explicit formatting (or COM) for merged header/dashboard blocks.
  - `range.set-number-format` expects US locale format codes.

## 7. Mandatory Verification Before Delivery
1. Run a formula error audit (`range.get-special-cells` with `cellKind: "errors"`) across summary/guide sheets — require **0 errors**.
2. Reconcile `SUM` of all monthly/detail tabs against the cleaned master record count and weekly dashboard sums.
3. Capture live Excel **screenshots** of the guide, KPI/callout cards, every chart, and bottom conclusion blocks; inspect the images for clipping, overlap, locale formatting, and breathing room before saving.
4. Confirm `saved: true` and report exact file links and proof metrics.
```

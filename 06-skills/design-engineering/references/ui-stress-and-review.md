# Worst-Case UI Stress Testing, State Machines & Interface/Motion Review

Distilled from Emil Kowalski (`break-ui`, `review-animations`) and Jakub Krehel (`state-machine`, `interface-review`). Used by `/fe` (self-check before hand-off) and `/qa` (read-only UI verification & defect reporting).

---

## 1. Worst-Case UI Stress Protocol (`break-ui`)

Never judge a component only on "Jane Doe / 12 items" demo data. When building or auditing data-heavy UI (tables, lists, cards, modals, badges):

### A. 5 Stress Datasets (Dev-Only Switch / Fixture Boundary)
Swap data at the props/mock boundary (never hardcode CSS hacks) across:
1. **Demo:** Normal happy-path baseline.
2. **Worst case (mixed across first visible rows):** Long hyphenated/non-Latin names (`Aleksandra Wisniewska-Kowalczyk`), unbreakable emails (`bartholomew.fitzgerald@northwind-industries-holdings.example.com`), 1-char names (`Jo`), missing optional fields, extreme formatted currency/decimals, long badge labels.
3. **Empty (`0` items):** Zero/no-results state.
4. **One (`1` item):** Pluralization (`"1 item"` vs `"1 items"`) and singular layout balance.
5. **Huge (`1,000+` rows):** Scroll/virtualization performance and sticky header alignment.

Test at: **component's real container width**, **320px**, **200% browser zoom**, and **dark mode / RTL** if supported.

### B. Exact Failure-Signature Fix Table

| Symptom | Root Cause | Exact Fix |
| --- | --- | --- |
| Avatar/icon squished into oval | Flex child shrinking | `flex-shrink: 0` on avatar/icon/fixed controls |
| Text overflows box or pushes trailing `...` menu off-screen | Flex/grid child defaults to `min-width: auto` | `min-width: 0` on flex child; `minmax(0, 1fr)` on grid track; `flex-shrink: 0` on trailing action |
| Long email/URL breaks container horizontally | No break points in string | `overflow-wrap: anywhere` (avoid `word-break: break-all` on headings) |
| Badge wraps awkwardly onto 2 lines | Badge shrunk | `white-space: nowrap; flex-shrink: 0` on badge; let title/middle yield |
| Avatar floats vertically off-center next to 3-line name | `align-items: center` on multi-line row | Use `align-items: flex-start` once text can wrap |
| Filenames/hashes/emails indistinguishable on ellipsis | End-truncation cuts differing suffix | Truncate in the middle (`Q3-report...v12-final.pdf`); **never** truncate numbers, prices, or dates |
| Numbers jitter or columns misalign | Proportional font figures | `font-variant-numeric: tabular-nums` + `Intl.NumberFormat` |
| Orphaned `-` where optional role is missing | Empty placeholder rendered | Omit row/line when empty, or reserve consistent height intentionally |
| Tall diacritics / scripts clipped top or bottom | Tight `line-height` + `overflow: hidden` | Raise `line-height` (>=1.4) or remove vertical clipping |
| Truncated text unreadable | `ellipsis` with no fallback | Provide tooltip/title or full value in detail inspector |

---

## 2. All-States Workbench (`state-machine`)

When polishing a complex component (inspector modal, pipeline diagram, form wizard), list every branch the component can reach (`Data`: loading, empty, error, one, typical, paginated, stale refetch; `Role/Permission`; `Feature`: disabled/locked) and verify **all states** on a throwaway scratch view or Storybook state switcher before shipping. Keep pending/loading states pinned still so they can actually be inspected.

---

## 3. Change-Scoped Interface & Motion Review (`/qa` & `/fe` Audit)

When auditing a branch or uncommitted UI diff:

1. **Scope & 1-Hop Blast Radius:** Inspect `git diff --name-only` (and removed `-` lines for deleted `aria-label`, `outline`, `prefers-reduced-motion`). For shared components or tokens, expand **1 hop** to direct consumer views (2 hops for global tokens, capped at 5 consumers).
2. **Motion Check (10 Triggers):** Flag `transition: all`, `scale(0)`, `ease-in` on UI, duration `> 300ms` on routine UI, animation on keyboard shortcuts/100+-per-day actions, centered `transform-origin` on popovers, keyframes on rapid toggles/toasts, layout-property animations, parent CSS-var drag recalc, missing `prefers-reduced-motion`, or ungated `:hover` on touch.
3. **Classify Every Finding Status:**
   - `Introduced`: Created by this diff.
   - `Regression`: Broke/weakened previously working UI or a11y.
   - `Pre-existing`: Existed before this branch (list at most 3 plainly; do not block PR on unrelated legacy unless critical).

### Required Review Output Table

```markdown
| Severity | Status | Location (`file:line`) | Before | After | Why |
| --- | --- | --- | --- | --- | --- |
| HIGH | Regression | `src/Modal.tsx:42` | `aria-label` removed | Restore `aria-label="Close"` | Icon control lost accessible name |
| MEDIUM | Introduced | `src/Menu.tsx:18` | `transition: all 350ms ease-in` | `transition: transform 180ms var(--ease-out), opacity 180ms var(--ease-out)` | `ease-in` + >300ms feels sluggish; `all` risks layout animation |
```

**Verdict Gate:** Return **Block** if any `HIGH` finding remains (feel-breaking motion, keyboard/100+-per-day animation, `scale(0)`/`ease-in`, broken contrast/focus/a11y, unreachable control on worst-case data). Return **Approve** otherwise. `/qa` must report findings back to `/fe` via `DEFECT REPORT` and **never** edit production UI files directly.

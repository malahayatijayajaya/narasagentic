# UI Polish, Optical Precision, Layout & WCAG 2.2 Accessibility

Distilled from Jakub Krehel (`better-ui`, `better-typography`, `better-colors`, `better-layout`, `better-accessibility`) and Impeccable (`craft-floor.md`, `operate.md`).

---

## 1. Surfaces, Geometry & Optical Alignment

- **Concentric Border Radius:** `outerRadius = innerRadius + padding + borderWidth`. (Example: `8px` inner button + `8px` container padding = `16px` outer card.) Past `24px` padding or asymmetric insets, treat as independent surfaces.
- **Optical Alignment:** Nudge `2px` less padding on the icon side of icon+text buttons; shift asymmetric play triangles slightly right toward their tip; fix off-center SVG glyphs at the SVG viewBox rather than CSS hacks.
- **Elevation vs Structure:** Declare elevation **once** (subtle tone step or soft offset shadow, never a `1px` dark border under a wide shadow). Reserve shadows for floating chrome (`menu`, `dialog`, `popover`).
- **Forced-Colors Mode Ring:** Add `border: 1px solid transparent` alongside any shadow-only ring so Windows High Contrast / forced-colors still draws an edge.
- **Image Inset Outline:** Give content photos `outline: 1px solid oklch(0 0 0 / 0.1); outline-offset: -1px;` (`oklch(1 0 0 / 0.1)` in dark mode) to prevent white/dark backgrounds from bleeding into edges. Skip on transparent logos/illustrations.
- **Browser Surfaces & Icons:** Style `::selection`, `caret-color`, custom scrollbars, and `text-underline-offset` using project tokens. Use one icon library per surface, match icon stroke (`1.5px` at 400 weight up to `2.5px` at 700), and use `currentColor` inside SVGs.
- **Theme Switch Safety:** Temporarily disable CSS transitions (`disableTransitionOnChange` or a 1-frame no-transition class) when toggling light/dark theme so elements do not smear colors asynchronously.

---

## 2. Typography & Numbers

- **Scale & Hierarchy:** Use unitless `line-height` (`1.05-1.15` display, `1.2-1.3` headings, `1.5-1.6` body; >=`1.4` for text wrapping 3+ lines). Below `18px`, keep font weight >=`400` (`100-300` only at `28px+`).
- **Tracking:** Headings >=24px take `-0.01em` to `-0.02em` (never tighter than `-0.04em`); uppercase micro-labels take `+0.05em`; body stays at `0`.
- **Measure & Wrapping:** Cap prose at `60-75ch`. Use `text-wrap: balance` on headings (never paragraphs) and `text-wrap: pretty` on paragraphs. Use `text-align: start` across app UI.
- **Tabular Numbers:** Always apply `font-variant-numeric: tabular-nums` on prices, KPIs, counters, timers, and numeric table columns so numbers align and never jitter on live updates.
- **Mobile Input Floor:** Keep `<input>`, `<select>`, `<textarea>` at `16px` on mobile (`text-base sm:text-sm`) to stop iOS Safari from auto-zooming the viewport.
- **Root Font Smoothing & Selection:** Set `-webkit-font-smoothing: antialiased` on root once. Keep text selectable; reserve `user-select: none` strictly for drag/gesture handles.

---

## 3. Color Tokens & Roles

- **Primitives vs Semantics:** Primitives hold palette values (`--slate-900`); components reference **only** semantic role tokens (`--color-bg-surface`, `--color-text-muted`, `--color-accent-solid`).
- **Neutral & Accent Discipline:** One neutral ramp, one accent ramp, and only status ramps actually rendered. Keep status hues >=`15 deg` apart in OKLCH hue from the brand accent. On colored surfaces, tint secondary text from that hue/foreground rather than flat gray.
- **One Primary Action Per View:** Fill one primary action button; keep sibling actions neutral/secondary. Pair status colors with an icon or text label (never color alone).

---

## 4. Layout & Container Discipline

- **Group by Space First:** Inter-group gap >= `2x` intra-group gap (`8px` inside -> `16px+` between). Use dividers only when whitespace cannot carry structure.
- **Scroll Containment & Viewports:** Set `overscroll-behavior: contain` on all scrollable modals, drawers, and dropdowns. Use `100dvh` (not `100vh`) for mobile full-height panes, `width: 100%` (not `100vw`), and `scroll-padding-block-start` equal to sticky header height.
- **Content-Driven Breakpoints & Growth:** Use `@container` inside reusable components; never fix `width` or `height` on text boxes (`min-height` instead); use CSS logical properties (`margin-inline-start`, `padding-inline-end`, `inset-inline-start`).
- **Empty, Loading & Error States:** Use layout-matched skeletons (not centered spinners) while loading. Empty states explain what belongs there and offer one concrete action; errors state the cause and a retry path.

---

## 5. WCAG 2.2 Accessibility Floor

- **Native First:** `<button>` for actions, `<a href>` for links, `<dialog>.showModal()` (or `inert` on background + `role="dialog" aria-modal="true"`) with focus trap + restore focus to trigger on close.
- **Focus Visible & Order:** Style `:focus-visible` with >= `3:1` contrast against adjacent colors. Never `outline: none` without a custom ring. Never use positive `tabindex` (`0` or `-1` only); keep DOM order equal to visual order.
- **Hit Areas & Forms:** Min `24x24px` (aim `40x40px` desktop, `44x44px` touch); extend small icon buttons via pseudo-elements without overlapping neighbors; every drag needs a single-pointer button/menu alternative. Label every input (`<label>`), keep submit buttons enabled and validate on submit (`aria-invalid="true"` + `aria-describedby` + focus first invalid field), never block paste.
- **Contrast & Live Regions:** `4.5:1` body/placeholder text, `3:1` large text (`>=24px` or `>=18.67px` bold) and UI boundaries/focus rings. Mount a stable empty `role="status"` region for polite updates (toasts/counts) and reserve `role="alert"` strictly for urgent errors.

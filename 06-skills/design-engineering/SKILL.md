---
name: design-engineering
description: >-
  Production UI engineering, fluid physical motion, React/Next.js View Transitions,
  optical polish, WCAG 2.2 accessibility, and worst-case UI stress testing.
  Use when implementing or reviewing interactive components, animations, route transitions,
  design tokens, or responsive layouts. Pairs with design-taste-frontend (which handles art direction).
disable-model-invocation: false
---

# Design Engineering — Craft Floor, Motion & React Execution

This skill governs **how interfaces behave, move, scale, and survive real data** in production.
Art direction, visual world, and page composition belong to `design-taste-frontend` (`taste-skill`). Never duplicate that step here.

---

## 1. Surface Mode Gate (Choose First)

| Mode | Examples | Scale & Surface Rules |
| --- | --- | --- |
| **Operate** (Default for apps) | Dashboards, admin, tables, settings, editors | Fixed `rem` scale (1.125-1.2 ratio), 1 sans font (`tabular-nums` on numbers), <=5% accent, flat resting surfaces (shadows only on floating overlays), skeleton loading over centered spinners, familiar native affordances. |
| **Persuade / Read / Experience** | Landing pages, docs, showcases | Follow the direction dealt by `design-taste-frontend` (`SKILL.md`). One authored focal motion moment; keep supporting UI restrained. |

**Rule:** An explicit brief or committed `DESIGN.md` / design token system always outranks generic defaults.

---

## 2. The 5 Non-Negotiable Execution Gates

1. **Motion Frequency Gate (Delete Before Tuning):**
   - **100+ times/day** (keyboard shortcuts, command palettes, rapid typing): **NO animation.** Instant state change.
   - **Tens of times/day** (row hovers, tab switches, list nav): <=150ms opacity/color, or instant.
   - **Occasional** (modals, drawers, toasts, popovers): 150-300ms (up to 500ms only for large sheets/drawers).
   - **Rare / first-time** (onboarding, empty-state reveal, completion): delight budget allowed.
2. **Physicality & Easing Gate:**
   - Every animation must name a purpose: *feedback*, *spatial consistency*, *state indication*, *preventing jarring jumps*, or *explanation*.
   - **BANNED:** `transition: all`, `transform: scale(0)` (start from `scale(0.95)` + `opacity: 0`), `ease-in` on UI entrances, and bounce/elastic easing on utility controls.
   - Popovers/dropdowns/tooltips scale from trigger (`transform-origin: var(--transform-origin)`); modals stay centered.
3. **GPU & Interruptibility Gate:**
   - Animate **only** compositor properties (`transform`, `opacity`) plus bounded `clip-path` or `<20px` `blur()`. Never animate `width`, `height`, `margin`, `padding`, `top`, `left` (except measured accordion height).
   - Rapidly triggered UI (toasts, toggles) must use CSS transitions, `@starting-style`, WAAPI, or springs (`bounce: 0` default) so they retarget mid-flight; `@keyframes` restart from zero.
   - **NEVER** drive child `transform` via an inherited CSS variable on a parent during drag (causes descendant style-recalc storm), and **NEVER** animate via React `setState` inside `rAF`/`pointermove`/`scroll` (mutate `ref.current.style` or a MotionValue).
   - Keep hover hit-targets stationary (`.card:hover .card-surface { transform: translateY(-2px) }`) so edges never flicker.
4. **React 19 & Next.js Architecture Gate:**
   - Use native `<ViewTransition>` + `startTransition` + `addTransitionType` for route/shared-element continuity; place `<ViewTransition>` directly before DOM children.
   - React 19+: no `forwardRef` (accept `ref` prop directly) and prefer `use()` over `useContext()`. Avoid boolean-prop proliferation by using compound components.
   - Eliminate client/server waterfalls (`Promise.all`), avoid barrel import bloat, use ternary (`? : null`) instead of `&&` for numeric/string conditionals.
5. **Accessibility & Worst-Case Floor:**
   - Honor `prefers-reduced-motion: reduce` (cross-fade opacity; drop spatial travel), `prefers-reduced-transparency`, and gate hover styles behind `@media (hover: hover) and (pointer: fine)`.
   - Minimum AA hit area `24x24px` (target `40x40px` desktop, `44x44px` touch); validate forms on submit without disabling submit buttons; use `overscroll-behavior: contain` on scrollable overlays.
   - Every text column in flex/grid needs `min-width: 0` / `minmax(0, 1fr)`, fixed elements need `flex-shrink: 0`, long strings need `overflow-wrap: anywhere`.

---

## 3. Progressive Disclosure References (Load On Demand)

| When you are doing... | Load this file |
| --- | --- |
| Implementing springs, curves, drag gestures, `clip-path`, `@starting-style`, WAAPI, or debugging frame drops | [references/motion-and-physics.md](references/motion-and-physics.md) |
| Adding page/shared-element transitions (`<ViewTransition>`), React 19 composition, or Next.js performance fixes | [references/react-nextjs-transitions.md](references/react-nextjs-transitions.md) |
| Tuning radius, optical alignment, shadows, typography, OKLCH tokens, layout rules, or WCAG 2.2 a11y | [references/ui-polish-and-a11y.md](references/ui-polish-and-a11y.md) |
| Running worst-case data stress tests (`break-ui`), state-machine workbenches, or PR/animation reviews (`/qa` & `/fe`) | [references/ui-stress-and-review.md](references/ui-stress-and-review.md) |

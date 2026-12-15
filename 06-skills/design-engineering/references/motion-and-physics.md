# Motion, Fluid Physics & Frame-Budget Engineering

Distilled from Emil Kowalski (`animate`, `emil-design-eng`, `animation-performance`), Apple WWDC *Designing Fluid Interfaces*, and Impeccable (`animate.md`).

---

## 1. Timing & Easing Tokens (Extend Existing Tokens First)

Never invent generic `cubic-bezier(0.4, 0, 0.2, 1)` defaults. Reuse project tokens if present; otherwise standardize on:

```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);        /* UI entrances & exits */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);    /* on-screen repositioning / morphs */
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);     /* iOS-like sheet / drawer travel */
}
```

| Situation | Curve | Duration Budget |
| --- | --- | --- |
| Button press (`:active:not(:disabled)`) | `ease-out` | `100-160ms` (`scale(0.96)` or `0.97`) |
| Tooltips & small popovers | `--ease-out` | `125-200ms` (0ms on subsequent instant hovers) |
| Dropdowns, selects, menus | `--ease-out` | `150-250ms` |
| Modals, drawers, toasts | `--ease-drawer` / `ease` (toasts) | `200-450ms` (exits ~60-70% of enter duration) |
| Cross-fade state / icon swap | `--ease-out` or `bounce: 0` spring | `200-300ms` (add `filter: blur(2px-4px)` bridge) |
| Deliberate hold-to-confirm press | `linear` (press) / `ease-out` (release) | Slow press (`1.5-2s`), snappy release (`200ms`) |

---

## 2. Cheapest Tool Decision Ladder

1. **CSS Transition:** Hover, `:active`, attribute toggles, rapidly triggered UI (interruptible, retargets mid-flight).
2. **CSS `@starting-style`:** Entry animations on mount without `useEffect` mounted-state boilerplate.
3. **CSS Keyframes (Compositor-Only):** Predetermined one-shot sequences that must stay smooth while JS loads.
4. **WAAPI (`element.animate()`):** Programmatic triggers with off-main-thread GPU compositing and zero dependencies.
5. **Spring Library (`motion/react`):** Drag gestures, momentum projection, interruptible shared-layout/exit choreography.

---

## 3. Fluid Gesture & Spring Physics (Apple WWDC + Vaul/Sonner)

- **Instant Response:** React on `pointerdown`, never wait for `click`/`pointerup` to show touch feedback.
- **Direct 1:1 Tracking:** Call `el.setPointerCapture(e.pointerId)`, preserve exact `grabOffset`, require ~10px hysteresis before committing drag direction, ignore extra fingers if `isDragging` is true.
- **Critically Damped Default:** Use `{ type: 'spring', bounce: 0, duration: 0.4 }` (`damping: 1.0`). Reserve bounce (`0.1-0.25`) strictly for momentum-driven flicks/drags.
- **Interruptibility:** Always animate from the live on-screen *presentation* value, never from a stale logical target. Decompose 2D drags into independent X and Y springs.
- **Velocity Handoff & Momentum Projection:** Pass release velocity (`px/s`) into the spring, and project landing target using exponential decay:
  ```js
  function project(velocityPxPerSec, decelerationRate = 0.998) {
    return (velocityPxPerSec / 1000) * decelerationRate / (1 - decelerationRate);
  }
  const target = nearestSnapPoint(currentPos + project(releaseVelocity));
  // Dismiss flicks immediately when velocity > 0.11 px/ms even before full distance threshold.
  ```
- **Rubber-Banding at Boundaries:** Resist past limits smoothly instead of hard-stopping:
  ```js
  function rubberband(overshoot, dimension, constant = 0.55) {
    return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
  }
  ```
- **Spatial Symmetry & Exit:** Panels slide out the exact direction they entered. Use percentage `translateY(100%)` for unknown drawer/toast heights.

---

## 4. High-Craft CSS Recipes

- **Blur-Bridged State/Icon Swap:** Combine `scale(0.9)` + `opacity: 0` + `filter: blur(2px-4px)` (never `blur >= 20px`) when two states overlap awkwardly during cross-fade.
- **Instant Subsequent Tooltips:** Delay initial tooltip; once open, set `[data-instant]` to `transition-duration: 0ms` on adjacent tooltips.
- **`clip-path: inset()` Reveals & Tabs:**
  - Scroll reveal: `clip-path: inset(0 0 100% 0)` -> `inset(0 0 0 0)`.
  - Hold-to-delete overlay: `clip-path: inset(0 100% 0 0)` -> `inset(0 0 0 0)` (`2s linear` on `:active`, `200ms ease-out` on release).
  - Seamless sliding tab text color: duplicate tab list as active overlay and animate its `clip-path: inset(...)` instead of syncing per-label color transitions.
- **Stagger:** `30-80ms` between items (`opacity: 0; translateY(8px)`). Never block pointer input while stagger runs.
- **Translucent Materials:** On glass/blur toolbars (`backdrop-filter: blur(20px) saturate(180%)`), add a bright top edge (`border-top: 1px solid rgba(255,255,255,0.4)`) and provide solid fallback under `@media (prefers-reduced-transparency: reduce)`.

---

## 5. Frame Budget & Jank Prevention (16.7ms @ 60Hz / 8.3ms @ 120Hz)

| Symptom | Root Cause | Fix |
| --- | --- | --- |
| Stutter on open/resize | Animating `width`/`height`/`top`/`left`/`margin`/`padding` | Replace with `transform` (`scale`/`translate`) and `opacity` |
| Choppy shadow pulse | Animating `box-shadow` repaints every frame | Toggle opacity on a pre-rendered pseudo-element shadow or `filter: drop-shadow()` |
| Jank during route load | JS `rAF` / Motion `layoutId` competes with main thread | Switch busy route/tab indicators to CSS transitions, View Transitions, or WAAPI |
| Drag lags as list grows | Updating `--css-var` on parent recalculates all child styles | Mutate `el.style.transform = ...` directly on the moving element |
| React drops frames | Calling `setState` inside `rAF`, `scroll`, or `pointermove` | Write to `ref.current.style` or MotionValue outside React render |
| Motion `x`/`y` drops frames | Motion versions `< 14.2` animate shorthands on main thread | Upgrade to `motion >= 14.2` or animate full `transform` string |
| 1px jump on start/end | Late GPU layer promotion | Add `will-change: transform` only on the specific measured element |

# React 19, Next.js App Router & Native View Transitions

Distilled from Vercel Agent Skills (`react-view-transitions`, `react-best-practices`, `composition-patterns`).

---

## 1. Native React `<ViewTransition>` Priority & Rules

Available out of the box in **Next.js App Router** (do not install `react@canary`) and **React 19.3+**. Only `startTransition`, `useDeferredValue`, or `Suspense` triggers `<ViewTransition>` (plain `setState` does not).

Implement applicable patterns in priority order:
1. **Shared Element (`name`):** List-to-detail morph ("same thing, going deeper").
2. **Suspense Reveal:** `enter`/`exit` string props when async data arrives.
3. **List Identity (per-item `key`):** Reorder / filter / delete morphs.
4. **State Change (`enter`/`exit`):** Appearing/disappearing UI blocks.
5. **Route Change (page-level):** Type-keyed `nav-forward` / `nav-back` slides for hierarchical navigation; fade or `default="none"` for lateral tab switches (never imply depth on tabs).

### Critical Pitfalls & Solutions

- **Placement Rule:** `<ViewTransition>` **must** appear before any DOM nodes inside its branch (`<div><ViewTransition>...</ViewTransition></div>` breaks `enter`/`exit`; put `<ViewTransition><div>...</div></ViewTransition>`).
- **Use `default="none"` on Typed/Shared VTs:** Prevents unintended root cross-fades on background revalidations or `useDeferredValue` updates. Keep keyed list items bare or `update="auto"` so displaced siblings glide smoothly.
- **Unique `name` Rule:** Only one mounted element may hold a given `view-transition-name` at a time. Never put a static `name` inside a component rendered in both a modal and background page simultaneously; parameterize via prop (`photo-${id}`).
- **Text Size Morph Ghosting:** Shared elements snapshot rasters. When text changes size (card title -> H1), use `text-morph`:
  ```css
  ::view-transition-group(.text-morph) { animation-duration: 300ms; }
  ::view-transition-old(.text-morph) { display: none; }
  ::view-transition-new(.text-morph) { animation: none; object-fit: none; object-position: left top; }
  ```
- **Keep Page Interactive & Live During Transition:**
  ```css
  ::view-transition { pointer-events: none; }
  ::view-transition-old(root) { display: none; }
  ::view-transition-new(root) { animation: none; }
  @media (prefers-reduced-motion: reduce) {
    ::view-transition-old(*), ::view-transition-new(*), ::view-transition-group(*) {
      animation-duration: 0s !important;
      animation-delay: 0s !important;
    }
  }
  ```
- **Isolate Persistent Chrome & Popovers:** Give sticky navs, `backdrop-filter` headers, and open popovers a unique `view-transition-name` with `animation: none; z-index: 100;` (hide `::view-transition-old(persistent-nav) { display: none; }` for `backdrop-filter` elements to prevent flicker).
- **Sliding Tab Pill / Underline (Off Main Thread):** Share one `view-transition-name` across the active indicator (`::view-transition-group(.tab-pill) { animation-duration: 220ms; animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1); }` + disable old/new snapshots).
- **Next.js Integration:** Pass `transitionTypes={['nav-forward']}` on `next/link` or call `addTransitionType('nav-forward')` inside `startTransition(() => router.push(...))`. Note: browser Back button carries no transition type, so provide a clean `default` fallback.

---

## 2. React 19 Composition Patterns (Zero Boolean-Prop Bloat)

- **Avoid Boolean Prop Proliferation:** Never stack `isCompact`, `hasFooter`, `showIcon`, `isVariantB` on one component. Build **Compound Components** (`Card.Root`, `Card.Header`, `Card.Actions`) with explicit `children` instead of `renderX` props.
- **Context Interface Contract:** Share state via a typed `{ state, actions, meta }` provider context so only the provider knows whether state comes from local state, URL params, or a server cache.
- **React 19 APIs:** Accept `ref` directly as a prop (stop wrapping in `forwardRef`) and read context/promises with `use()` instead of `useContext()`.

---

## 3. Next.js & React Performance Rules (Priority Order)

1. **Eliminate Waterfalls (CRITICAL):** Check cheap synchronous guards before `await`; run independent awaits with `Promise.all()`; start promises early in Route Handlers; stream slow sections via `<Suspense>`.
2. **Bundle Size (CRITICAL):** Avoid barrel-file re-exports (`index.ts` pulling unused icons/modules); use `next/dynamic` for heavy charts/editors; defer non-critical third-party scripts; preload heavy routes on hover/focus.
3. **Server Performance (HIGH):** Authenticate every Server Action like a public API route; deduplicate per-request work with `React.cache()`; minimize props serialized across RSC -> Client boundaries; offload side-effects to `after()`.
4. **Re-Render & Rendering Hygiene:** Derive values during render instead of `useEffect` sync; use `startTransition` / `useDeferredValue` for heavy filter/search updates; use `useRef` for transient frame values; hoist static JSX outside components; use ternary (`cond ? <A /> : null`) instead of `count && <A />` (prevents rendering `0`); apply `content-visibility: auto` on long lists; use immutable `.toSorted()` and `Map`/`Set` for `O(1)` lookups.

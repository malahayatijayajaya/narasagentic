# Frontend Foundation Templates (`docs/01-foundation/frontend/`)

*(Create separate files when UI complexity justifies them; combine into `FRONTEND-DESIGN.md` for small apps.)*

---

## A. `UI-DESIGN-SYSTEM.md`
1. **Visual Direction & Surface Mode:** [Operate Mode (utility/data-heavy) vs Persuade Mode (marketing/editorial)]
2. **Color Tokens:** [Background, surface, text, border, primary accent (<=5% usage in Operate), semantic status colors]
3. **Typography Scale:** [Font family, base `rem` scale, weights, `tabular-nums` for metrics/tables]
4. **Spacing, Radius & Elevation:** [Spacing grid, concentric border radii, resting flat surfaces vs overlay elevation]
5. **Core Components & Responsive Breakpoints:** [Buttons, inputs, tables, modals/drawers, mobile `320px` to desktop]

---

## B. `UX-INTERACTION-DESIGN.md`
1. **Primary User Flows:** [Step-by-step entry, happy path, and recovery paths]
2. **Interaction & Motion Rules:** [Frequency gate (0ms on high-frequency actions, 150-300ms transitions), `prefers-reduced-motion`]
3. **UI States Matrix:** [Default, Hover, Focus-Visible, Active, Disabled, Loading (skeletons), Empty, Error]
4. **Feedback & Validation:** [Inline submit validation, actionable error recovery, toast/confirmation rules]

---

## C. `FRONTEND-ARCHITECTURE.md`
1. **Routing & Rendering Strategy:** [App Router / SPA / SSR boundaries and protected routes]
2. **Feature Organization:** [`src/features/<feature>/`, `src/shared/`, `src/infrastructure/`]
3. **State Management & Data Fetching:** [Local UI state, URL state, server-state caching (e.g., TanStack Query)]
4. **API Client Integration:** [Typed/validated DTO boundaries, auth token handling, error mapping]
5. **Performance Budgets:** [Code splitting, waterfall prevention, image/asset optimization]

---

## D. `CODE-DESIGN.md` (Frontend)
1. **Component Responsibilities:** [Presentational vs container/feature hooks; composition over prop-boolean explosion]
2. **Hook & Utility Patterns:** [Naming (`use*`), side-effect boundaries, cleanup rules]
3. **Accessibility & Styling Conventions:** [Semantic HTML, WCAG 2.2 AA contrast & hit targets, Tailwind/CSS token usage]
4. **Frontend Testing Conventions:** [Component/integration tests, keyboard & worst-case overflow checks]

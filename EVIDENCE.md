# Evidence and provenance audit

This file records where the design decisions in this dashboard came from and how they were checked. It is the Phase 6 quality gate. Tokens and rules live in `DESIGN.md`, the UX brief in `PRODUCT.md`, and the action inventory in `ACTIONS.md`.

## 1. Layout references (shipped products)

| Reference | What it informed |
|---|---|
| Mobbin, Mercury web, `75298_Dashboard.webp` | A quiet sidebar grouped by job (Work, Fund, Records, Admin). Overviews follow title → main action → work queue → compact figures → supporting charts. |
| Mobbin, Mercury web, `0010_Mercury___Transaction_detail.webp` | List pages follow title → filters → summary → table. Amounts are right-aligned with `tabular-nums`, and status sits beside the name. Detail pages keep context beside the decision. |
| Studio Admin template (`infrastructure-header`, `analytics-kpi-strip`, `users-table`, Finance cards) | Card density, border, radius and spacing rhythm. The KPI strip, data table and page header were rebuilt from these. |

## 2. Brand system

| Source | What it informed |
|---|---|
| `awesome-design-md` Mercury `DESIGN.md` | Calm neutral surfaces with one accent colour used sparingly. Figures rely on hierarchy, not colour. |
| `awesome-design-md` Linear `DESIGN.md` | A single typeface at a tight scale (24–30px titles, 14px body, 12px minimum labels), with subtle borders instead of shadows. |
| The brief | Inter only, and primary `#00C685`. |

Decisions that depart from the references, with reasons:
- **Dark text on the green.** White on `#00C685` is 2.23:1, so `#071510` (8.38:1) is used instead.
- **Green links and icons.** These use `brand-text`: `#007A51` on light, `#00C685` on dark. Raw `#00C685` on white is too faint for text.
- **Raw colour values** appear only in `src/app/globals.css`. Components use semantic tokens.

## 3. Anti-slop and data-viz checks

- **Data-viz skill:** the chart palette passed `validate_palette.js` in both modes, and charts follow its rules:
  - light: `#009E68 #2563EB #D97706 #7C3AED #E11D48`
  - dark: `#009E68 #3B82F6 #D97706 #8B5CF6 #E11D48`
  - The original dual-axis claims chart became two aligned charts. Each chart has a "View as table" fallback. Status always carries a text label, never colour alone.
- **Nothing decorative:**
  - No gradients, glow, pulsing dots or bento grids.
  - No invented marketing copy: all figures come from `src/lib/takaful/metrics.ts`, with definitions and periods.
  - Demo-only actions are labelled "Demo".
- **No overstated controls:** the Controls card claims only what the browser demo enforces, and states that it isn't server-side security.

## 4. Components

- **Primitives:** all come from the template's local shadcn `src/components/ui` (radix-nova), which is unmodified, as `AGENTS.md` requires. `src/components/calendar` is also unmodified.
- **Nothing imported from outside:** no components came from 21st.dev, Vengeance UI, React Bits or Canvas UI. The template already had every primitive needed, so no dependencies were added.
- **Charts:** the template's Recharts wrapper (`components/ui/chart.tsx`).
- **Removed:** the DiceBear avatars, which sent names to an outside service, were replaced with initials.

## 5. Accessibility and states (Phase 6)

| Check | Result |
|---|---|
| Automated audit (labels, names, headings, landmarks) on 12 pages | No issues |
| Contrast of text, focus ring and chart colours | Passed in light and dark mode (see `DESIGN.md` §1) |
| Keyboard | Visible focus ring; every action reachable; dialogs trap focus and return it |
| Card titles | Exposed as level-2 headings under each page's single `h1` |
| Reduced motion | `prefers-reduced-motion` disables CSS transitions and Recharts animation |
| Loading / error | `dashboard/loading.tsx` shows a skeleton (`aria-busy`, status text); `dashboard/error.tsx` offers Try again and Back to overview inside the shell |
| Empty states | Every list and queue has an empty state with a next step |
| Responsive | 375, 768 and 1440px: no page-level sideways scroll. Below 1024px, lists switch to stacked rows, so no actions sit off-screen |
| Print | Payment schedule prints on A4; screen-only chrome hidden |

## 6. Workflow rules verified by tests

`npm test` runs 27 tests on `src/lib/takaful/rules.ts`. They cover:
- **Net payout and excess:** the excess total, and net never going below £0.
- **Co-sign threshold:** £10,000.00 compared with £10,000.01.
- **Co-sign checks:** the requester can't co-sign; a missing permission; an invalid PIN.
- **Payout blocks:** the wrong claim status; a double release; Frozen, Suspended or Banned accounts.
- **Reconcile:** bulk reconcile skips failed collections.

## 7. Known limits

- This is a browser-only demo. The role switcher, PIN and permission checks aren't real security.
- Real payouts need server-side sign-in, permissions, transactions and an audit log.
- Open questions are still listed in `PRODUCT.md`: damage-specific excess, the Wakala total and enforcing approval limits.

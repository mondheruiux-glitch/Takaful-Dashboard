# Takaful UK Staff Dashboard — DESIGN.md (locked)

Base: Studio Admin template, shadcn `radix-nova`, Tailwind v4. All colours live in `src/app/globals.css`; components use semantic classes only (`bg-card`, `text-muted-foreground`, `text-brand-text`, …). No hex, rgb or oklch values in components.

References: Mobbin Mercury `75298_Dashboard.webp`, `0010_Mercury___Transaction_detail.webp` (quiet sidebar; title → filters → summary → table; right-aligned amounts; status beside the name). Mercury and Linear `DESIGN.md` (one accent colour, used sparingly).

## 1. Colour

### Surfaces and text

| Token | Light | Dark | Use |
|---|---|---|---|
| `background` | `#F8FAF9` | `#071510` | App canvas |
| `card` | `#FFFFFF` | `#0B1C15` | Cards, tables, sidebar (light) |
| `popover` | `#FFFFFF` | `#0E241B` | Menus, sheets, dialogs |
| `foreground` | `#0B1C15` | `oklch(0.985 0 0)` | Primary text |
| `muted` / `secondary` / `accent` | `#F1F4F2` | `#12291F` | Hover rows, chips, subtle fills |
| `muted-foreground` | `#5B6661` | `#9DB0A7` | Secondary text (≥5.3:1 / ≥6.7:1) |
| `border` | `#E4E7EC` | white 7% | Hairlines (decorative) |
| `input` | `#879089` | `#5E7068` | Form control borders (≥3:1) |
| `sidebar` | `#FFFFFF` | `#071510` | Sidebar surface |

### Brand

| Token | Light | Dark | Rule |
|---|---|---|---|
| `primary` / `sidebar-primary` | `#00C685` | `#00C685` | Fills only: primary buttons, selected state, progress |
| `primary-foreground` | `#071510` | `#071510` | Text on green (8.38:1). Never white (2.23:1) |
| `brand-text` (new) | `#007A51` | `#00C685` | Green text and icons: links, active nav icon (≥4.8:1) |
| `ring` | `#007A51` | `#33D49D` | Focus rings. Components draw a solid `border-ring` (≥5:1) plus a 50% halo; the dark value keeps the halo ≥3:1 |

**Green means primary action or selection.** It is not a status colour. One filled green button per view region.

### Data and status

| Token | Light | Dark | Series |
|---|---|---|---|
| `chart-1` | `#009E68` | `#009E68` | Participant fund / primary series |
| `chart-2` | `#2563EB` | `#3B82F6` | Claims reserve / comparison |
| `chart-3` | `#D97706` | `#D97706` | Wakala fee / third series |
| `chart-4` | `#7C3AED` | `#8B5CF6` | Fourth series |
| `chart-5` | `#E11D48` | `#E11D48` | Outflow / failure series |
| `destructive` | `#B91C1C` | `#F87171` | Destructive actions and errors. Light value keeps text ≥4.5:1 on its own 10% and 20% tints over `card` |

Validated with the `dataviz` palette checker (lightness band, chroma floor, colour-blind separation, normal-vision floor, ≥3:1 on `card`) in both modes. Dark-mode chart green steps down from the brand `#00C685` to stay in the dark lightness band; brand green remains for buttons and selection.

Chart rules: categorical colours in this fixed order, never cycled; one y-axis per chart (no dual axis); a legend for ≥2 series plus direct labels for ≤4; text in text tokens, never series colours; tooltip on hover; a table view for every chart.

Status badges use Tailwind palette tints with a **text label always present**:

| Tone | Statuses | Classes |
|---|---|---|
| success | Active, Approved, Paid, Collected, Reconciled | `bg-emerald-500/10 text-emerald-800 dark:text-emerald-300` |
| info | Submitted, Pending, Open | `bg-blue-500/10 text-blue-800 dark:text-blue-300` |
| warning | Under Review, Awaiting Information, Retried, Medium | `bg-amber-500/10 text-amber-800 dark:text-amber-300` |
| danger | Failed, Rejected, Critical, Suspended, Frozen, Banned | `bg-rose-500/10 text-rose-800 dark:text-rose-300` |
| neutral | Closed, Dismissed, Low, Cancelled | `bg-muted text-muted-foreground` |

## 2. Typography

One family: **Inter** (`next/font/google`, variable, Latin). Mono uses the system stack (`ui-monospace, SFMono-Regular, Menlo, monospace`), not a web font.

| Style | Size / line height | Weight | Use |
|---|---|---|---|
| Page title | 24px → 30px at `sm` / 1.2 | 600, tracking-tight | One per page |
| Section title | 16px / 1.4 | 600 | Card and section headers |
| KPI value | 24px–30px / 1 | 600, `tabular-nums` | Figures |
| Body | 14px / 1.5 | 400 | Default |
| Label / meta | 12px / 1.4 | 500 | Column headers, captions. Never below 12px |

Every currency, count, percentage, date and ID uses `tabular-nums`. Currency is GBP, `en-GB`: `£13,900`, pence only where they matter (`£38.50`).

## 3. Space, radius, elevation

- Spacing: 4px grid (`gap-1` = 4px). Page padding `p-4 md:p-6`; section gap `gap-4 md:gap-6`; card padding follows the `Card` component.
- Radius: `--radius: 0.625rem` (10px). `sm` 6px, `md` 8px, `lg` 10px, `xl` 14px. Cards `rounded-xl`, controls `rounded-md`, badges `rounded-md`.
- Elevation: hairline border or `ring-1 ring-foreground/10` plus `shadow-xs` at most. Popovers and sheets use the component defaults. No glow, gradients or coloured shadows.
- Touch targets: ≥40px on mobile for row actions and icon buttons.

## 4. Layout patterns

- **Page:** `PageHeader` (title, description, meta badges, one primary action) → work queue → `KpiStrip` → supporting cards.
- **KPI strip:** one bordered container, divided cells (no card-in-card), 2 columns on mobile, 4 at `xl`. Each cell: label, value, definition or period, optional delta badge.
- **Lists:** Mercury pattern — filters row, optional summary row, table. Amounts right-aligned. Status badge beside the primary name. On mobile, rows become stacked cards with the key fields.
- **Detail:** main column + sticky decision panel (`lg`), bottom action bar on mobile.
- **Overlays:** `Sheet` for detail and multi-field forms; `AlertDialog` for the final confirmation of money, sanctions and anything irreversible. Never stack dialogs.

## 5. Motion

- Only on state change: open/close, tab change, row insert/remove. Use the component defaults (`tw-animate-css`) or CSS transitions ≤ 200ms, `ease-out`.
- Respect `prefers-reduced-motion` (`motion-safe:` / `motion-reduce:`).
- No new motion library. No pulsing, shimmer beyond skeletons, parallax or scroll-jacking.

## 6. Content

- Sentence case for titles and buttons. Buttons say the outcome: "Release £1,550", "Request co-sign", not "Submit".
- Figures carry their definition: "Claims cover · pool ÷ claims paid · Jul 2026".
- Simulated actions are badged "Demo action".
- Use initials avatars; no third-party avatar services.

## 7. Accessibility

WCAG 2.2 AA. Visible `ring` focus on every interactive element. Icon-only buttons have `aria-label`. Form errors use `aria-describedby` and `aria-invalid`. Live updates (toasts, queue changes) are announced via `sonner`. Colour is never the only signal.

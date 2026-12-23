# Takaful UK — Staff Dashboard: UX Brief & PRD

Scope: the internal staff dashboard at `/dashboard` for four roles. The participant portal and the public site are out of scope and stay in the existing app.

## Problem

Staff open the dashboard to act on work, not to read metrics. Today's screens lead with KPI cards, and several cross-role workflows look connected but are not saved or shared:

- An approved claim never reaches Finance.
- A referral filed from a claim file never reaches Management.
- Payout releases on the Finance overview are lost on reload.
- "Dual" sign-off over £10,000 is completed by one person.
- Bulk reconciliation can mark a failed Direct Debit as collected.

## Goal

Each role lands on the work waiting for them, can finish it in place, and the next role sees the result — after a reload and in another tab.

## Personas and primary question

| Role | Person | Primary question | Primary action |
|---|---|---|---|
| Claims Handler | Omar Hassan | What do I review next? | Review next claim |
| Finance | Amira Siddiqui | What money needs action? | Release payout / request co-sign |
| Management | Ahmed Khan | What needs my decision? | Co-sign payout / decide referral |
| Super Admin | Zayd Al-Mansoor | Is the operation under control? | Co-sign, review exceptions |

Context of use: desktop first (1280–1920px), with full use on tablet and phone for approvals on the move. Users are trained staff handling money and member accounts, so accuracy and confidence beat speed.

## Information hierarchy (every overview)

1. **Header** — role title, period, one primary action.
2. **Work queue** — the items this role must act on, ranked, with who acts next.
3. **KPI strip** — 4 figures with their definition and period.
4. **Supporting context** — charts and secondary panels.

Progressive disclosure: row → side sheet for detail and forms → `AlertDialog` for final confirmation. Never stack dialogs.

## Requirements

**Must**
- Role switcher (demo) with `?role=`, saved choice, and a default of Claims Handler.
- Shared, saved workflow state across roles, reloads and tabs.
- Payouts of £10,000 or less: one confirmation. Over £10,000: request by one person, co-sign by a different person with a 4–6 digit PIN (never stored).
- Figures computed in one place, labelled with definition and period.
- Lists: URL-saved search, filters and tabs; sorting; pagination; CSV of filtered rows; empty, loading and error states.
- WCAG 2.2 AA: contrast, keyboard use, visible focus, labelled controls, announced updates.
- Light and dark mode.

**Won't (this project)**
- Participant portal, public site, real authentication, a backend, or real bank integration.

## Success criteria

- The four end-to-end scenarios in the plan pass in the browser, including a reload and a second tab.
- No page-level horizontal scroll at 375, 768 and 1440px.
- `npm run check`, `npx tsc --noEmit` and `npm run build` pass.

## Honesty rules

- Simulated actions (bank retry, notices, payout transfer) are labelled "Demo action". The interface never claims a bank received anything.
- Role switcher, PIN and permission checks are not security. Real payouts need server-side auth and an audit log.

# Action inventory

Every action on the original pages and where it lives in the redesign. Nothing is dropped without approval.

- **Keep:** same action, same page.
- **Merge:** combined with another action or a shared flow.
- **Move:** relocated to another page (phase noted).

Simulated actions (bank retries, notices, transfers) are labelled "Demo action" wherever they appear.

## Phase 3

### Claims Handler overview (`ClaimHandlerDashboard`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Open My Queue (header CTA) | Merge | "Review next claim" opens the top-ranked claim; "Open my queue" stays as a secondary button |
| Filter Overdue (SLA alert strip) | Merge | "Over SLA" tab in the queue card; the alert links to it |
| Quick filters All / Mine / Overdue / Awaiting | Merge | Tabs: Needs review · Awaiting information · Over SLA · With Finance |
| Review → per row | Keep | Row opens the claim file |
| Pipeline overview, handling-time card | Keep | Side panel |
| Claims volume & value (dual-axis chart) | Keep, changed | Two aligned charts (volume, value) — no dual axis |

### My queue (`/dashboard/queue`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Search my queue | Keep | Search box, saved in the URL |
| Open claim | Keep | Row link |

### All claims (`/dashboard/claims`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Search by ID, name or type | Keep | Search box, saved in the URL |
| Status filter pills | Keep | Status filter, saved in the URL |
| New claim | Keep | Button shown once `/claims/new` exists (Phase 5) |
| Open claim | Keep | Row link |
| — | New | Sort, pagination, CSV of the filtered rows |

### Claim file (`/dashboard/claims/[id]`)

| Original action | Who | Decision | Where it lives now |
|---|---|---|---|
| Approve claim & set settlement | Handler | Keep | Primary action → Approve sheet (gross, certificate excess, net) → confirm |
| Request documents (6 presets + instructions) | Handler | Keep | "Request information" sheet with the same presets |
| Reject claim (5 clause presets + custom, declaration) | Handler | Keep | "Reject" sheet with the same grounds and declaration |
| View decision letter | Handler, Management | Keep | "Decision letter" sheet on decided claims |
| Re-open claim | Handler | Keep | Shown on rejected claims |
| Refer participant to Management | Handler | Keep, fixed | "More" menu → referral sheet. Now saves a real referral that Management sees |
| Add note / message participant (internal toggle) | All staff | Keep | Messages tab composer |
| Upload document (mock) | Handler | Keep | Evidence tab, labelled demo |
| Reassign handler and priority | Management | Keep | "More" menu → Reassign sheet |
| Authorise ex-gratia payout | Management | Keep, changed | "More" menu → records an approved ex-gratia amount, then the normal payout rules apply (co-sign over £10,000) |
| Manage account standing | Management | Move | "More" menu → links to the participant's account actions (Phase 5); until then the referral flow covers sanctions |
| Authorise dual sign-off (Director PIN) | Management | Merge | Shared co-sign flow: requires Finance's request and a different signer |
| Mark paid / release payment | Finance | Merge | Shared release flow (≤ £10,000) or request co-sign (> £10,000) |

### Finance overview (`FinanceDashboard`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Export CSV (toast only, nothing downloaded) | Keep, fixed | Downloads the payout queue as CSV |
| Retry Direct Debit | Keep | Row action, demo-labelled; never marks the contribution collected |
| Send grace-period notice | Keep | Row action, demo-labelled |
| Report to Management | Keep | Referral sheet; saves a real referral |
| Release payout | Keep, changed | Confirmation dialog first |
| Dual sign-off with PIN (Finance alone) | Merge | Request co-sign; Management or Super Admin signs |
| Shariah governance links (surplus, Qard Hasan, cash book) | Move | Links appear once Pool and Transactions are built (Phase 4) |

### Claim payments (`/dashboard/claims-payments`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Search approved claims | Keep | Search box, saved in the URL |
| Release / dual sign-off | Merge | Shared release and co-sign flow |
| Export CSV | Keep | Filtered rows |
| Reset released claims (demo) | Move | "Reset demo data" in Settings (Phase 5) |

### Management overview (`ManagementDashboard`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Sign & release (PIN) | Merge | Co-sign sheet in the decision inbox |
| Referral details drawer | Keep | Referral sheet |
| View file | Keep | Link to the claim (when the referral has one) |
| Take action — interim (warning, freeze payouts, pause DD, forensic audit) | Keep | Referral sheet, "Interim action" section |
| Take action — final (suspend, ban, dismiss) | Keep | Referral sheet, "Final decision" section, reason required, confirmation |

### Super Admin overview (`SuperAdminDashboard`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Sign & release (PIN) | Merge | Co-sign sheet in the decision inbox |
| Provision staff / Add handler | Move | Shown once Staff is built (Phase 5) |

## Phase 4

### Contributions (`/dashboard/contributions`, staff view)

| Original action | Decision | Where it lives now |
|---|---|---|
| Search by ID, name or certificate | Keep | Search box, saved in the URL |
| Status tabs | Keep | Status filter, saved in the URL |
| Open contribution (detail drawer, recovery journey) | Keep | Row opens a detail sheet with the recovery steps and history |
| Retry Direct Debit (BACS re-presentation) | Keep | Detail sheet and row, demo-labelled; never marks it collected |
| Escalate to Management | Merge | "Report to Management" — saves a real referral (same flow as the Finance overview) |
| Quick reply to participant (3 templates) | Keep | Detail sheet; logs the message (demo, nothing sent) |
| Reconcile one contribution | Keep, changed | Confirmation that the money arrived another way, then marks it collected |
| Reconcile all outstanding | Keep, fixed | Skips failed collections; they need an individual, confirmed reconcile |
| Update bank mandate (participant form) | Not in scope | Participant portal; stays in the original app |

### Transactions (`/dashboard/transactions`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Search transactions | Keep | Search box, saved in the URL |
| Open transaction (detail drawer) | Keep | Detail sheet |
| Reconcile one | Keep, changed | Confirmation; failed collections need explicit confirmation the money arrived |
| Reconcile all pending | Keep, fixed | Skips failed collections |
| Export CSV | Keep | Filtered rows |
| Reset reconciliations (demo) | Move | "Reset demo data" in Settings (Phase 5) |

### Takaful pool (`/dashboard/pool`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Pool balance trend | Keep | Chart with table view |
| Reserve ratio gauge ("min 3.0×") | Keep, changed | "Claims cover" figure without the unsourced 3.0× minimum |
| Capital allocations 70/15/15 | Keep | Contribution split card |
| Recent cash book flows | Keep | Latest transactions with a link to Transactions |
| Surplus distribution (cash, renewal discount, charity) | Keep | Sheet with method choice and confirmation; demo-labelled, recorded in this browser |
| Qard Hasan explainer (deficit steps) | Keep | Expandable explainer |
| Export CSV | Keep | Pool ledger summary |

### Risk (`/dashboard/risk`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Exposure by peril | Keep | Bar chart with table view; labelled demo figures |
| Insured value by region | Keep | Bar chart with table view; labelled demo figures |
| — | New | Open claims by peril, from live claim data |

## Phase 5

### Participants (`/dashboard/participants`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Search by name, ID or email | Keep | Search box, saved in the URL |
| Filter by Direct Debit / account status | Keep | Filters, saved in the URL |
| Open participant file | Keep | Row link |
| Refer for investigation (Claims) | Keep, moved to file | Participant file header → referral sheet; saves a real referral |
| Report financial irregularity (Finance) | Keep, moved to file | Participant file header → same report sheet as Contributions |
| Executive disciplinary console — interim and final actions (Management) | Merge | Referral sheet from the decision inbox for open referrals; "Account standing" sheet for direct changes |

### Participant file (`/dashboard/participants/[id]`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Tabs: overview, certificate, claims, contributions, payments, documents, activity | Merge | Overview · Claims · Money · Activity (certificate and documents in Overview; contributions and payments in Money) |
| Reconcile a transaction | Keep | Money tab, same confirmed reconcile as Transactions |
| Download certificate schedule (toast only) | Keep, fixed | Opens the certificate schedule, which can be printed |
| Account standing (Management, from claim file "More") | Keep | "Account standing" sheet with reason and confirmation |

### Certificates (`/dashboard/certificates`, `/new`, `/[id]`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Search, status filter, export CSV | Keep | List page |
| New certificate wizard (member and property → cover and limits → terms → review) | Keep | `/certificates/new`, same steps, saved to `takaful_custom_certificates_v1` |
| Certificate tabs (schedule, claims) | Keep | Schedule and Claims sections |
| Copy certificate ID / address | Keep | Copy buttons |

### New claim (`/dashboard/claims/new`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Multi-step intake (certificate, incident, damage and safety, amount and evidence, review) | Keep | Same steps; creates a real claim in the handler's queue |
| Upload files (mock) | Keep | File names recorded, demo-labelled |

### Staff (`/dashboard/staff`)

| Original action | Decision | Where it lives now |
|---|---|---|
| Search, role and status filters | Keep | URL filters |
| Provision staff (name, email, role, title, department, limit) | Keep | "Add staff" sheet |
| Suspend / reactivate staff | Keep | Row action with confirmation |
| View staff profile and performance | Keep | Detail sheet |

### Documents, Notifications, Support, Settings

| Original action | Decision | Where it lives now |
|---|---|---|
| Documents: category tabs, search | Keep | Filters, saved in the URL |
| Documents: download (no file behind it) | Keep, labelled | "Demo — no file attached" |
| Notifications: filters, mark read, mark all read, dismiss | Keep, fixed | Read and dismissed state is saved and shared with the header bell |
| Support: role inbox, search, status filter, open ticket | Keep | Inbox with URL filters |
| Support: reply with quick replies, attach (mock), change status | Keep | Ticket sheet |
| Support: create ticket | Keep | "Log a ticket" for a participant |
| Settings: profile, notification preferences, organisation details | Keep | Saved in this browser |
| Settings: change password, 2FA | Keep, labelled | Demo only: validated, never stored, no real sign-in |
| Reset demo data (from Claim payments and Transactions) | Moved here | Settings → Demo data, with confirmation |

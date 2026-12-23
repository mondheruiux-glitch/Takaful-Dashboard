import { formatGBP } from "@/lib/format";
import type { ClaimView } from "@/lib/takaful/claim-store";
import { CLAIM_SLA_DAYS, isWithHandler, netPayable, nextActor } from "@/lib/takaful/rules";

import { StatusBadge } from "../status-badge";
import type { WorkQueueItem } from "../work-queue";

const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 } as const;

/** Priority first, then oldest first. */
export function byPriorityThenAge(a: ClaimView, b: ClaimView) {
  return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || b.daysOpen - a.daysOpen;
}

/** A claim as a queue row. Shows the age against the SLA only while the handler owns it. */
export function claimQueueItem(claim: ClaimView, opts?: { href?: string; viewerIsHandler?: boolean }): WorkQueueItem {
  const actor = nextActor(claim);
  const amount = claim.status === "Approved" || claim.status === "Paid" ? netPayable(claim) : claim.amountClaimed;
  return {
    id: claim.id,
    href: opts?.href ?? `/dashboard/claims/${claim.id}`,
    title: claim.participantName,
    reference: claim.id,
    badges: (
      <>
        <StatusBadge status={claim.status} />
        <StatusBadge status={claim.priority} />
      </>
    ),
    detail: `${claim.type} · ${claim.coverType}`,
    amount: formatGBP(amount),
    age: isWithHandler(claim.status) ? { days: claim.daysOpen, slaDays: CLAIM_SLA_DAYS } : undefined,
    nextActor: opts?.viewerIsHandler && actor === "Claims handler" ? "You" : actor,
  };
}

/** The claim to review next: highest priority, then oldest, skipping claims waiting on the participant. */
export function nextClaimToReview(claims: readonly ClaimView[]): ClaimView | undefined {
  const ranked = [...claims].sort(byPriorityThenAge);
  return ranked.find((c) => c.status !== "Awaiting Information") ?? ranked[0];
}

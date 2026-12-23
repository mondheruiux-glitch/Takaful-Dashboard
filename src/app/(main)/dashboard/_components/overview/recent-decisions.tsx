"use client";

import { usePayouts, useReports } from "@/hooks/use-takaful";
import { formatDateTime, formatGBP } from "@/lib/format";

import { StatusBadge } from "../status-badge";
import { WorkQueue, type WorkQueueItem } from "../work-queue";

/** Closed referrals and co-signed payouts, so decisions stay visible after they leave the inbox. */
export function RecentDecisions() {
  const reports = useReports();
  const { audit } = usePayouts();

  const decided: WorkQueueItem[] = reports
    .filter((r) => r.finalActionDetails)
    .map((r) => ({
      id: `report-${r.id}`,
      title: r.participantName,
      reference: r.id,
      badges: <StatusBadge status={r.status} />,
      detail: `${r.finalActionDetails?.action} by ${r.finalActionDetails?.takenBy} · ${r.finalActionDetails?.date}`,
    }));

  const cosigned: WorkQueueItem[] = audit
    .filter((a) => a.kind === "dual")
    .map((a) => ({
      id: `payout-${a.claimId}`,
      href: `/dashboard/claims/${a.claimId}`,
      title: `Payout ${a.reference}`,
      reference: a.claimId,
      badges: <StatusBadge status="Paid" />,
      detail: `${a.releasedByName} + ${a.coSignedByName ?? ""} · ${formatDateTime(a.at)}`,
      amount: formatGBP(a.net),
    }));

  return (
    <WorkQueue
      title="Recent decisions"
      description="Referrals closed and payouts co-signed. Recorded in this browser."
      items={[...cosigned, ...decided]}
      empty={{ title: "No decisions yet", description: "Closed referrals and co-signed payouts appear here." }}
    />
  );
}

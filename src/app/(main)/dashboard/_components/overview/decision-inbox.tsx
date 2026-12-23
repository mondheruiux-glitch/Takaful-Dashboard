"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { usePayouts, useReports } from "@/hooks/use-takaful";
import { formatGBP } from "@/lib/format";

import { PayoutAction } from "../payout-action";
import { StatusBadge } from "../status-badge";
import { WorkQueue, type WorkQueueItem } from "../work-queue";
import { ReferralSheet } from "./referral-sheet";

const OPEN_REFERRAL = ["Pending Management Review", "Pre-Action Taken"] as const;

/** One inbox for co-signatures and compliance referrals (Management and Super Admin). */
export function DecisionInbox({ includeReferrals = true }: { readonly includeReferrals?: boolean }) {
  const { queue } = usePayouts();
  const reports = useReports();
  const [openReportId, setOpenReportId] = useState<string | null>(null);

  const cosigns: WorkQueueItem[] = queue
    .filter((item) => item.dual)
    .map(({ claim, net, request }) => ({
      id: `cosign-${claim.id}`,
      href: `/dashboard/claims/${claim.id}`,
      title: claim.participantName,
      reference: claim.id,
      badges: (
        <StatusBadge
          status={request ? "Co-sign requested" : "Not yet requested"}
          tone={request ? "warning" : "neutral"}
        />
      ),
      detail: request
        ? `Requested by ${request.requestedByName} · gross ${formatGBP(claim.grossAssessedAmount ?? net)} − excess ${formatGBP(claim.excessDeducted ?? 0)}`
        : "Waiting for Finance to request",
      amount: formatGBP(net),
      action: <PayoutAction claim={claim} request={request} />,
    }));

  const openReports = reports.filter((r) => (OPEN_REFERRAL as readonly string[]).includes(r.status));
  const referrals: WorkQueueItem[] = includeReferrals
    ? openReports.map((r) => ({
        id: `referral-${r.id}`,
        title: r.participantName,
        reference: r.id,
        badges: (
          <StatusBadge
            status={r.status === "Pre-Action Taken" ? "Interim action taken" : "Referral"}
            tone={r.status === "Pre-Action Taken" ? "warning" : "info"}
          />
        ),
        detail: `${r.category} · from ${r.reporterName}`,
        action: (
          <Button size="sm" variant="outline" className="h-10 md:h-7" onClick={() => setOpenReportId(r.id)}>
            Review
          </Button>
        ),
      }))
    : [];

  const openReport = reports.find((r) => r.id === openReportId);

  return (
    <>
      <WorkQueue
        title="Decisions waiting on you"
        description={
          includeReferrals
            ? "Payouts over £10,000 to co-sign, and compliance referrals."
            : "Payouts over £10,000 to co-sign."
        }
        items={[...cosigns, ...referrals]}
        empty={{ title: "Nothing to decide", description: "Co-signatures and referrals will appear here." }}
      />
      {openReport ? (
        <ReferralSheet report={openReport} open onOpenChange={(o) => setOpenReportId(o ? openReport.id : null)} />
      ) : null}
    </>
  );
}

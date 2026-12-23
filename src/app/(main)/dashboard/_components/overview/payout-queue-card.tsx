"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { usePayouts } from "@/hooks/use-takaful";
import { formatGBP } from "@/lib/format";

import { PayoutAction, PayoutStatusBadge } from "../payout-action";
import { WorkQueue } from "../work-queue";

/** Approved, unpaid claims with the right payout action for the viewer. */
export function PayoutQueueCard({ className, limit }: { readonly className?: string; readonly limit?: number }) {
  const { queue } = usePayouts();
  const shown = limit ? queue.slice(0, limit) : queue;

  return (
    <WorkQueue
      className={className}
      title="Payouts to release"
      description="Approved claims. Over £10,000 needs a co-signature from Management or a Super Admin."
      headerAction={
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/claims-payments">All payments</Link>
        </Button>
      }
      items={shown.map(({ claim, net, request }) => ({
        id: claim.id,
        href: `/dashboard/claims/${claim.id}`,
        title: claim.participantName,
        reference: claim.id,
        badges: <PayoutStatusBadge claim={claim} request={request} />,
        detail: claim.exGratia
          ? `Ex-gratia award · ${claim.exGratia.reason}`
          : `Gross ${formatGBP(claim.grossAssessedAmount ?? net)} − excess ${formatGBP(claim.excessDeducted ?? 0)}`,
        amount: formatGBP(net),
        action: <PayoutAction claim={claim} request={request} />,
      }))}
      empty={{ title: "No payouts waiting", description: "Approved claims appear here for release." }}
      footer={
        limit && queue.length > limit ? (
          <Link href="/dashboard/claims-payments" className="text-brand-text underline-offset-4 hover:underline">
            {queue.length - limit} more in Claim payments
          </Link>
        ) : undefined
      }
    />
  );
}

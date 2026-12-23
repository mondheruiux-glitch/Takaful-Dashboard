"use client";

import Link from "next/link";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePayouts } from "@/hooks/use-takaful";
import { formatCount, formatGBP, formatPercent, formatSignedPercent } from "@/lib/format";
import { collectionRate, DEMO_SURPLUS, PERIOD_LABEL, poolBalance, poolChange } from "@/lib/takaful/metrics";
import { useRole } from "@/stores/role/role-provider";

import { KpiStrip } from "../kpi-strip";
import { PageHeader } from "../page-header";
import { DemoBadge } from "../status-badge";
import { ContributionSplit } from "./contribution-split";
import { FailedDebitsCard } from "./failed-debits-card";
import { exportPayoutQueue } from "./payout-csv";
import { PayoutQueueCard } from "./payout-queue-card";
import { PoolBalanceChart } from "./pool-balance-chart";

export function FinanceOverview() {
  const { user } = useRole();
  const { queue } = usePayouts();
  const queueTotal = queue.reduce((sum, item) => sum + item.net, 0);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Finance"
        description={`${user.name} · ${PERIOD_LABEL}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/dashboard/pool">Pool and surplus</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/transactions">Cash book</Link>
            </Button>
            <Button variant="outline" onClick={() => exportPayoutQueue(queue)} disabled={queue.length === 0}>
              <Download aria-hidden="true" />
              Export payout queue
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:gap-6 2xl:grid-cols-5">
        <PayoutQueueCard className="2xl:col-span-3" />
        <FailedDebitsCard className="2xl:col-span-2" />
      </div>

      <KpiStrip
        items={[
          {
            label: "Pool balance",
            value: formatGBP(poolBalance.value),
            definition: poolBalance.definition,
            delta: { text: formatSignedPercent(poolChange.pct), tone: "positive", label: poolChange.definition },
          },
          {
            label: "Collection rate",
            value: formatPercent(collectionRate.value),
            definition: `${formatGBP(collectionRate.collected)} of ${formatGBP(collectionRate.due)} · ${PERIOD_LABEL}`,
          },
          {
            label: "Payout queue",
            value: formatGBP(queueTotal),
            definition: `${formatCount(queue.length)} approved ${queue.length === 1 ? "claim" : "claims"} unpaid`,
          },
          {
            label: "Year-end surplus",
            value: formatGBP(DEMO_SURPLUS.amount),
            definition: `${formatCount(DEMO_SURPLUS.eligibleMembers)} eligible members · estimate`,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <PoolBalanceChart />
        </div>
        <div className="xl:col-span-2">
          <ContributionSplit />
        </div>
      </div>

      <p className="flex items-center gap-2 text-muted-foreground text-xs">
        <DemoBadge />
        No money moves from here. Payouts, retries and notices are recorded in this browser only.
      </p>
    </div>
  );
}

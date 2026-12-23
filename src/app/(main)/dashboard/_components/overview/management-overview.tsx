"use client";

import { formatCount, formatGBP, formatPercent, formatSignedPercent } from "@/lib/format";
import {
  activeParticipants,
  claimsThisMonth,
  collectionRate,
  PERIOD_LABEL,
  participantGrowth,
  poolBalance,
  poolChange,
} from "@/lib/takaful/metrics";
import { useRole } from "@/stores/role/role-provider";

import { KpiStrip } from "../kpi-strip";
import { PageHeader } from "../page-header";
import { ClaimsTrendCharts } from "./claims-trend-charts";
import { DecisionInbox } from "./decision-inbox";
import { ParticipantGrowthChart } from "./participant-growth-chart";
import { PoolBalanceChart } from "./pool-balance-chart";
import { RecentDecisions } from "./recent-decisions";

export function ManagementOverview() {
  const { user } = useRole();

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Management" description={`${user.name} · ${PERIOD_LABEL}`} />

      <DecisionInbox />

      <KpiStrip
        items={[
          {
            label: "Active participants",
            value: formatCount(activeParticipants.value),
            definition: activeParticipants.definition,
            delta: {
              text: `+${formatCount(participantGrowth.added)}`,
              tone: "positive",
              label: participantGrowth.definition,
            },
          },
          {
            label: "Pool balance",
            value: formatGBP(poolBalance.value),
            definition: poolBalance.definition,
            delta: { text: formatSignedPercent(poolChange.pct), tone: "positive", label: poolChange.definition },
          },
          {
            label: "Claims this month",
            value: formatCount(claimsThisMonth.count),
            definition: `${formatGBP(claimsThisMonth.value)} claimed · ${PERIOD_LABEL}`,
          },
          {
            label: "Collection rate",
            value: formatPercent(collectionRate.value),
            definition: collectionRate.definition,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-2">
        <ParticipantGrowthChart />
        <PoolBalanceChart />
      </div>

      <ClaimsTrendCharts />

      <RecentDecisions />
    </div>
  );
}

"use client";

import { useClaims, useContributions } from "@/hooks/use-takaful";
import { formatCount, formatMultiple, formatPercent } from "@/lib/format";
import {
  activeParticipants,
  claimsCover,
  claimsToContributions,
  handlerSla,
  PERIOD_LABEL,
  staffSla,
} from "@/lib/takaful/metrics";
import { isOverSla } from "@/lib/takaful/rules";
import { useRole } from "@/stores/role/role-provider";

import { KpiStrip } from "../kpi-strip";
import { PageHeader } from "../page-header";
import { StatusBadge } from "../status-badge";
import { WorkQueue } from "../work-queue";
import { claimQueueItem } from "./claim-queue-item";
import { ContributionSplit } from "./contribution-split";
import { DecisionInbox } from "./decision-inbox";
import { PoolBalanceChart } from "./pool-balance-chart";
import { GovernanceControls, TeamCapacity } from "./team-and-controls";

export function SuperAdminOverview() {
  const { user } = useRole();
  const claims = useClaims();
  const contributions = useContributions();
  const overSla = claims.filter(isOverSla);
  const failedDd = contributions.filter((c) => c.status === "Failed" || c.status === "Retried");

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Operations" description={`${user.name} · ${PERIOD_LABEL}`} />

      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-2">
        <DecisionInbox includeReferrals={false} />
        <WorkQueue
          title="Exceptions"
          description="Claims over SLA and failed collections across the team."
          items={[
            ...overSla.map((c) => claimQueueItem(c)),
            ...failedDd.map((c) => ({
              id: c.id,
              title: c.participantName,
              reference: c.certificateId,
              badges: <StatusBadge status={`Direct Debit ${c.status.toLowerCase()}`} tone="danger" />,
              detail: `Due ${c.dueDate} · ${c.retryCount} ${c.retryCount === 1 ? "retry" : "retries"}`,
              nextActor: "Finance",
            })),
          ]}
          empty={{ title: "No exceptions", description: "Nothing is over SLA or failing." }}
        />
      </div>

      <KpiStrip
        items={[
          {
            label: "Active participants",
            value: formatCount(activeParticipants.value),
            definition: activeParticipants.definition,
          },
          { label: "Claims cover", value: formatMultiple(claimsCover.value), definition: claimsCover.definition },
          {
            label: "Staff SLA",
            value: formatPercent(staffSla.value, { isPercent: true }),
            definition: `${staffSla.definition} · handlers ${formatPercent(handlerSla.value, { isPercent: true })}`,
          },
          {
            label: "Claims ÷ contributions",
            value: formatPercent(claimsToContributions.value),
            definition: claimsToContributions.definition,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <TeamCapacity />
        </div>
        <GovernanceControls />
      </div>

      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <PoolBalanceChart />
        </div>
        <div className="xl:col-span-2">
          <ContributionSplit />
        </div>
      </div>
    </div>
  );
}

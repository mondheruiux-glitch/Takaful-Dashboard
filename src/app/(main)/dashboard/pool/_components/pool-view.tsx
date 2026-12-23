"use client";

import Link from "next/link";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLedger } from "@/hooks/use-takaful";
import { downloadCsv } from "@/lib/csv";
import { formatGBP, formatMultiple, formatSignedPercent } from "@/lib/format";
import {
  claimsCover,
  contributionSplit,
  PERIOD_LABEL,
  poolBalance,
  poolChange,
  reportedBalances,
} from "@/lib/takaful/metrics";
import { cn } from "@/lib/utils";
import { useRole } from "@/stores/role/role-provider";

import { KpiStrip } from "../../_components/kpi-strip";
import { ContributionSplit } from "../../_components/overview/contribution-split";
import { PoolBalanceChart } from "../../_components/overview/pool-balance-chart";
import { PageHeader } from "../../_components/page-header";
import { SurplusCard } from "./surplus-card";

const QARD_HASAN_STEPS = [
  { title: "Deficit", text: "Claims exceed the pool, for example after a severe winter storm." },
  { title: "Interest-free loan", text: "Takaful UK lends from its own reserves (Qard Hasan), with no interest." },
  { title: "Claims paid in full", text: "No member is penalised; approved claims are paid without delay." },
  { title: "Repaid from future surplus", text: "The loan is repaid only from later surpluses, with no surcharges." },
];

function QardHasan() {
  const inDeficit = poolBalance.value <= 0;
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          If the pool runs short: Qard Hasan
        </CardTitle>
        <CardDescription>
          Current position:{" "}
          <span className={cn("font-medium", inDeficit ? "text-destructive" : "text-foreground")}>
            {inDeficit ? "deficit" : `no deficit · balance ${formatGBP(poolBalance.value)}`}
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <details className="group">
          <summary className="w-fit cursor-pointer rounded-md text-brand-text text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            How a deficit is handled
          </summary>
          <ol className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {QARD_HASAN_STEPS.map((s, i) => (
              <li key={s.title} className="rounded-lg border p-3">
                <p className="font-medium text-sm">
                  {i + 1}. {s.title}
                </p>
                <p className="text-muted-foreground text-sm">{s.text}</p>
              </li>
            ))}
          </ol>
        </details>
      </CardContent>
    </Card>
  );
}

function RecentFlows() {
  const { can } = useRole();
  const ledger = useLedger().slice(0, 5);
  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="border-b">
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Recent cash book flows
        </CardTitle>
        <CardDescription>Latest entries in and out of the pool</CardDescription>
      </CardHeader>
      <ul className="divide-y">
        {ledger.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium">
                {t.participantName ?? (t.type === "WakalaFee" ? "Wakala fee" : t.type)}
              </span>
              <span className="text-muted-foreground text-xs">
                {t.date} · <span className="font-mono tabular-nums">{t.reference}</span>
              </span>
            </span>
            <span className={cn("font-medium tabular-nums", t.direction === "Inflow" && "text-brand-text")}>
              {t.direction === "Inflow" ? "+" : "−"}
              {formatGBP(t.amount)}
            </span>
          </li>
        ))}
      </ul>
      {can("view_transactions") ? (
        <div className="border-t px-4 py-3 text-sm">
          <Link href="/dashboard/transactions" className="text-brand-text underline-offset-4 hover:underline">
            Open the cash book
          </Link>
        </div>
      ) : null}
    </Card>
  );
}

export function PoolView() {
  const exportCsv = () =>
    downloadCsv(
      `pool-summary-${PERIOD_LABEL.replace(" ", "-").toLowerCase()}.csv`,
      ["Item", "Value", "Note"],
      [
        ["Pool balance (GBP)", poolBalance.value, poolBalance.definition],
        ["Contributions to date (GBP)", reportedBalances.contributionsToDate, ""],
        ["Claims paid to date (GBP)", reportedBalances.claimsPaidToDate, ""],
        ["Claims reserve (GBP)", reportedBalances.claimsReserve, "Recorded balance"],
        ["Wakala fees to date (GBP)", reportedBalances.wakalaFeesToDate, "Recorded; awaiting Finance confirmation"],
        ["Claims cover", claimsCover.value.toFixed(2), claimsCover.definition],
        ...contributionSplit.map((s) => [`Split: ${s.label} (%)`, s.pct, "Contribution allocation"] as const),
      ],
    );

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Takaful pool"
        description={`The shared fund that pays members’ claims · ${PERIOD_LABEL}`}
        actions={
          <Button variant="outline" onClick={exportCsv}>
            <Download aria-hidden="true" />
            Export summary
          </Button>
        }
      />

      <KpiStrip
        items={[
          {
            label: "Pool balance",
            value: formatGBP(poolBalance.value),
            definition: poolBalance.definition,
            delta: { text: formatSignedPercent(poolChange.pct), tone: "positive", label: poolChange.definition },
          },
          { label: "Claims cover", value: formatMultiple(claimsCover.value), definition: claimsCover.definition },
          {
            label: "Contributions to date",
            value: formatGBP(reportedBalances.contributionsToDate),
            definition: "Total collected into the pool",
          },
          {
            label: "Claims paid to date",
            value: formatGBP(reportedBalances.claimsPaidToDate),
            definition: "Total paid out to members",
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

      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-2">
        <SurplusCard />
        <QardHasan />
      </div>

      <RecentFlows />
    </div>
  );
}

"use client";

import Link from "next/link";

import { AlertTriangle, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClaims } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { formatCount } from "@/lib/format";
import type { ClaimView } from "@/lib/takaful/claim-store";
import { DEMO_HANDLING_TIME, PERIOD_LABEL } from "@/lib/takaful/metrics";
import { CLAIM_SLA_DAYS, HANDLING_TARGET_DAYS, isOverSla, isWithHandler } from "@/lib/takaful/rules";
import type { ClaimStatus } from "@/lib/takaful/types";
import { useRole } from "@/stores/role/role-provider";

import { KpiStrip } from "../kpi-strip";
import { PageHeader } from "../page-header";
import { WorkQueue } from "../work-queue";
import { byPriorityThenAge, claimQueueItem, nextClaimToReview } from "./claim-queue-item";
import { ClaimsTrendCharts } from "./claims-trend-charts";

type QueueTab = "review" | "awaiting" | "over-sla" | "finance";

const TABS: { value: QueueTab; label: string; filter: (c: ClaimView) => boolean }[] = [
  { value: "review", label: "Needs review", filter: (c) => c.status === "Submitted" || c.status === "Under Review" },
  { value: "awaiting", label: "Awaiting information", filter: (c) => c.status === "Awaiting Information" },
  { value: "over-sla", label: "Over SLA", filter: isOverSla },
  { value: "finance", label: "With Finance", filter: (c) => c.status === "Approved" },
];

const URL_DEFAULTS = { queue: "review" };

const PIPELINE: { status: ClaimStatus; label: string }[] = [
  { status: "Submitted", label: "Submitted" },
  { status: "Under Review", label: "Under review" },
  { status: "Awaiting Information", label: "Awaiting information" },
  { status: "Approved", label: "Approved, unpaid" },
  { status: "Paid", label: "Paid" },
];

export function ClaimHandlerOverview() {
  const { user } = useRole();
  const claims = useClaims();
  const { values, set } = useUrlState(URL_DEFAULTS);
  const mine = claims.filter((c) => c.assignedHandlerId === user.id);
  const withMe = mine.filter((c) => isWithHandler(c.status)).sort(byPriorityThenAge);
  const overSla = mine.filter(isOverSla);
  const next = nextClaimToReview(withMe);
  const tab = TABS.find((t) => t.value === values.queue) ?? TABS[0];
  const rows = mine.filter(tab.filter).sort(byPriorityThenAge);
  const maxPipeline = Math.max(1, ...PIPELINE.map((p) => mine.filter((c) => c.status === p.status).length));

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Claims"
        description={`${user.name} · ${PERIOD_LABEL}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/dashboard/queue">Open my queue</Link>
            </Button>
            {next ? (
              <Button asChild>
                <Link href={`/dashboard/claims/${next.id}`}>
                  Review next claim
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      {overSla.length > 0 && tab.value !== "over-sla" ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl bg-rose-500/10 px-4 py-3 text-rose-900 sm:flex-row sm:items-center dark:text-rose-200"
        >
          <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
          <p className="flex-1 text-sm">
            <span className="font-medium">
              {overSla.length} {overSla.length === 1 ? "claim is" : "claims are"} over the {CLAIM_SLA_DAYS}-day SLA.
            </span>{" "}
            Review these first.
          </p>
          <Button size="sm" variant="outline" onClick={() => set({ queue: "over-sla" })}>
            Show over SLA
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-3">
        <Tabs value={tab.value} onValueChange={(v) => set({ queue: v })} className="xl:col-span-2">
          <WorkQueue
            className="flex-1"
            tabPanel={tab.value}
            title="Your claims"
            description="Ranked by priority, then age. The SLA counts only while a claim is with you."
            toolbar={
              <TabsList
                variant="line"
                className="h-9 w-full justify-start overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
              >
                {TABS.map((t) => (
                  <TabsTrigger key={t.value} value={t.value} className="flex-none">
                    {t.label}
                    <span className="rounded-md bg-muted px-1.5 text-muted-foreground text-xs tabular-nums">
                      {mine.filter(t.filter).length}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
            }
            items={rows.map((c) => claimQueueItem(c, { viewerIsHandler: true }))}
            empty={{
              title: tab.value === "over-sla" ? "Nothing over SLA" : "Nothing here",
              description: "No claims in this view. Check another tab.",
            }}
          />
        </Tabs>

        <div className="flex flex-col gap-4 md:gap-6">
          <Card>
            <CardHeader>
              <CardTitle role="heading" aria-level={2} className="font-semibold">
                Your pipeline
              </CardTitle>
              <CardDescription>All claims assigned to you, by stage</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-3">
                {PIPELINE.map((p) => {
                  const count = mine.filter((c) => c.status === p.status).length;
                  return (
                    <li key={p.status} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span>{p.label}</span>
                        <span className="font-medium tabular-nums">{count}</span>
                      </div>
                      <Progress value={(count / maxPipeline) * 100} aria-label={`${p.label}: ${count}`} />
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle role="heading" aria-level={2} className="font-semibold">
                Handling time
              </CardTitle>
              <CardDescription>{DEMO_HANDLING_TIME.definition}</CardDescription>
            </CardHeader>
            <CardContent className="flex items-end justify-between gap-4">
              <p className="font-semibold text-3xl tabular-nums">{DEMO_HANDLING_TIME.averageDays}d</p>
              <p className="text-muted-foreground text-sm">
                Target {HANDLING_TARGET_DAYS}d ·{" "}
                <span className="font-medium text-foreground">
                  {(HANDLING_TARGET_DAYS - DEMO_HANDLING_TIME.averageDays).toFixed(1)}d under
                </span>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <KpiStrip
        items={[
          {
            label: "With you",
            value: formatCount(withMe.length),
            definition: "Submitted, under review or awaiting info",
          },
          {
            label: "Awaiting information",
            value: formatCount(mine.filter((c) => c.status === "Awaiting Information").length),
            definition: "Waiting on the participant",
          },
          {
            label: "Over SLA",
            value: formatCount(overSla.length),
            definition: `Open more than ${CLAIM_SLA_DAYS} days while with you`,
          },
          {
            label: "With Finance",
            value: formatCount(mine.filter((c) => c.status === "Approved").length),
            definition: "Approved, not yet paid",
          },
        ]}
      />

      <ClaimsTrendCharts />
    </div>
  );
}

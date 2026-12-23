"use client";

import { useState } from "react";

import Link from "next/link";

import { ArrowLeft, Flag, ShieldAlert, UserX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useCertificates,
  useClaims,
  useContributions,
  useLedger,
  useParticipants,
  useReports,
} from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { dateSortKey, formatDateTime, formatGBP } from "@/lib/format";
import { reconcileOne } from "@/lib/takaful/fund-store";
import { PARTICIPANT_ACTIVITY } from "@/lib/takaful/mock-data";
import { useRole } from "@/stores/role/role-provider";

import { claimQueueItem } from "../../../_components/overview/claim-queue-item";
import { ReportSheet } from "../../../_components/overview/failed-debits-card";
import { PageHeader } from "../../../_components/page-header";
import { ReconcileDialog } from "../../../_components/reconcile-dialog";
import { StatusBadge } from "../../../_components/status-badge";
import { WorkQueue } from "../../../_components/work-queue";
import { AccountStandingSheet, ReferParticipantSheet } from "./participant-actions";

type SheetId = "refer" | "report" | "standing";
const TAB_DEFAULTS = { tab: "overview" };
const RISK_TONE = { High: "danger", Medium: "warning", Low: "neutral" } as const;

function Facts({ rows }: { readonly rows: readonly (readonly [string, React.ReactNode])[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="font-medium sm:text-right">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ParticipantFile({ id }: { readonly id: string }) {
  const { actor, can } = useRole();
  const participant = useParticipants().find((p) => p.id === id);
  const claims = useClaims().filter((c) => c.participantId === id);
  const certificate = useCertificates().find((c) => c.participantId === id);
  const contributions = useContributions().filter((c) => c.participantId === id);
  const ledger = useLedger().filter((t) => t.participantId === id);
  const reports = useReports().filter((r) => r.participantId === id);
  const { values, set } = useUrlState(TAB_DEFAULTS);
  const [sheet, setSheet] = useState<SheetId | null>(null);

  if (!participant) {
    return (
      <Empty className="min-h-[50vh]">
        <EmptyHeader>
          <EmptyTitle>
            <h1>Participant {id} not found</h1>
          </EmptyTitle>
          <EmptyDescription>Check the ID, or the record was created in another browser.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild variant="outline">
            <Link href="/dashboard/participants">All participants</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  const reportBasis = {
    participantId: participant.id,
    participantName: participant.name,
    certificateId: certificate?.id ?? participant.id,
    amount: contributions[0]?.amount ?? certificate?.monthlyContribution ?? 0,
  };

  const activity = [
    ...PARTICIPANT_ACTIVITY.filter((a) => a.participantId === id).map((a) => ({
      at: `${a.date}${a.time ? ` ${a.time}` : ""}`,
      title: a.title,
      detail: a.description,
    })),
    ...reports.map((r) => ({
      at: r.createdAt,
      title: `Referral ${r.id} · ${r.status}`,
      detail: `${r.category} — from ${r.reporterName}`,
    })),
    ...(participant.lastAccountAction
      ? [
          {
            at: participant.lastAccountAction.at,
            title: `Account set to ${participant.lastAccountAction.accountStatus}`,
            detail: `${participant.lastAccountAction.reason} — ${participant.lastAccountAction.byName}`,
          },
        ]
      : []),
  ].sort((a, b) => dateSortKey(b.at) - dateSortKey(a.at));

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link href="/dashboard/participants">
          <ArrowLeft aria-hidden="true" />
          All participants
        </Link>
      </Button>

      <PageHeader
        title={participant.name}
        description={
          <>
            <span className="font-mono tabular-nums">{participant.id}</span> · member since {participant.memberSince}
          </>
        }
        meta={
          <>
            <StatusBadge status={participant.accountStatus ?? "Active"} />
            <StatusBadge status={`${participant.riskRating} risk`} tone={RISK_TONE[participant.riskRating]} />
          </>
        }
        actions={
          <>
            {can("flag_participant") ? (
              <Button variant="outline" onClick={() => setSheet("refer")}>
                <Flag aria-hidden="true" />
                Refer to Management
              </Button>
            ) : null}
            {can("reconcile_contributions") ? (
              <Button variant="outline" onClick={() => setSheet("report")}>
                <ShieldAlert aria-hidden="true" />
                Report payment issue
              </Button>
            ) : null}
            {can("manage_participant_account") ? (
              <Button variant="outline" onClick={() => setSheet("standing")}>
                <UserX aria-hidden="true" />
                Account standing
              </Button>
            ) : null}
          </>
        }
      />

      <Tabs value={values.tab} onValueChange={(t) => set({ tab: t })}>
        <TabsList variant="line" className="w-full justify-start overflow-x-auto [scrollbar-width:none]">
          <TabsTrigger value="overview" className="flex-none">
            Overview
          </TabsTrigger>
          <TabsTrigger value="claims" className="flex-none">
            Claims ({claims.length})
          </TabsTrigger>
          <TabsTrigger value="money" className="flex-none">
            Money
          </TabsTrigger>
          <TabsTrigger value="activity" className="flex-none">
            Activity
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle role="heading" aria-level={2} className="font-semibold">
                  Contact
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Facts
                  rows={[
                    ["Email", participant.email],
                    ["Phone", participant.phone],
                    ["Address", participant.address],
                    ["Previous claims", String(participant.totalClaims ?? 0)],
                  ]}
                />
                {participant.notes ? <p className="text-muted-foreground text-sm">{participant.notes}</p> : null}
                {participant.lastAccountAction ? (
                  <p className="rounded-md bg-amber-500/10 px-3 py-2 text-amber-900 text-sm dark:text-amber-200">
                    {participant.lastAccountAction.accountStatus}: {participant.lastAccountAction.reason} (
                    {participant.lastAccountAction.byName}, {formatDateTime(participant.lastAccountAction.at)})
                  </p>
                ) : null}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle role="heading" aria-level={2} className="font-semibold">
                  Cover
                </CardTitle>
                {certificate ? (
                  <CardDescription>
                    <Link
                      href={`/dashboard/certificates/${certificate.id}`}
                      className="font-mono text-brand-text tabular-nums underline-offset-4 hover:underline"
                    >
                      {certificate.id}
                    </Link>
                  </CardDescription>
                ) : null}
              </CardHeader>
              <CardContent>
                {certificate ? (
                  <Facts
                    rows={[
                      ["Status", <StatusBadge key="s" status={certificate.status} />],
                      ["Cover", certificate.coverType],
                      ["Monthly contribution", formatGBP(certificate.monthlyContribution)],
                      ["Excess", formatGBP(certificate.compulsoryExcess + certificate.voluntaryExcess)],
                      ["Renews", certificate.renewalDate],
                    ]}
                  />
                ) : (
                  <p className="text-muted-foreground text-sm">No certificate on file.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="claims" className="mt-4">
          <WorkQueue
            title="Claims"
            items={claims.map((c) => claimQueueItem(c))}
            empty={{ title: "No claims", description: `${participant.name} hasn’t made a claim.` }}
          />
        </TabsContent>

        <TabsContent value="money" className="mt-4">
          <div className="flex flex-col gap-4">
            <WorkQueue
              title="Contributions"
              items={contributions.map((c) => ({
                id: c.id,
                href: `/dashboard/contributions?open=${c.id}`,
                title: `Due ${c.dueDate}`,
                reference: c.id,
                badges: <StatusBadge status={c.status} />,
                detail: `${c.method} · ${c.retryCount} ${c.retryCount === 1 ? "retry" : "retries"}`,
                amount: formatGBP(c.amount),
              }))}
              empty={{ title: "No contributions in the sample", description: "Collections will appear here." }}
            />
            <WorkQueue
              title="Ledger entries"
              items={ledger.map((t) => ({
                id: t.id,
                title: t.type === "ClaimPayment" ? "Claim payment" : "Contribution",
                reference: t.reference,
                badges: <StatusBadge status={t.status} />,
                detail: t.date,
                amount: `${t.direction === "Inflow" ? "+" : "−"}${formatGBP(t.amount)}`,
                action:
                  can("reconcile_contributions") && !t.reconciled && !t.fromPayout ? (
                    <ReconcileDialog
                      name={participant.name}
                      amount={t.amount}
                      reference={t.id}
                      failed={t.status === "Failed"}
                      className="h-10 md:h-7"
                      onReconcile={(confirmedReceived) => reconcileOne(actor, t.id, { confirmedReceived })}
                    />
                  ) : undefined,
              }))}
              empty={{ title: "No ledger entries", description: "Payments in and out will appear here." }}
            />
          </div>
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle role="heading" aria-level={2} className="font-semibold">
                Activity
              </CardTitle>
              <CardDescription>Notices, referrals and account changes. Newest first.</CardDescription>
            </CardHeader>
            <CardContent>
              {activity.length === 0 ? (
                <p className="text-muted-foreground text-sm">No activity recorded.</p>
              ) : (
                <ol className="relative flex flex-col gap-4 border-l pl-5">
                  {activity.map((a) => (
                    <li key={`${a.at}-${a.title}`} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-card bg-chart-1"
                      />
                      <p className="font-medium text-sm">{a.title}</p>
                      <p className="text-muted-foreground text-xs">
                        {formatDateTime(a.at)} · {a.detail}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {sheet === "refer" ? (
        <ReferParticipantSheet participant={participant} open onOpenChange={(o) => setSheet(o ? "refer" : null)} />
      ) : null}
      {sheet === "standing" ? (
        <AccountStandingSheet participant={participant} open onOpenChange={(o) => setSheet(o ? "standing" : null)} />
      ) : null}
      {sheet === "report" ? (
        <ReportSheet contribution={reportBasis} open onOpenChange={(o) => setSheet(o ? "report" : null)} />
      ) : null}
    </div>
  );
}

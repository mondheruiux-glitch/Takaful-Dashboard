"use client";

import { useState } from "react";

import Link from "next/link";

import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClaims, usePayouts } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { CLAIM_SLA_DAYS, isOverSla } from "@/lib/takaful/rules";

import { PageHeader } from "../../../_components/page-header";
import { StatusBadge } from "../../../_components/status-badge";
import { ActivityTab, EvidenceTab, MessagesTab, OverviewTab } from "./claim-tabs";
import { DecisionPanel, MobileActionBar, type SheetId } from "./decision-panel";
import { ApproveSheet, RejectSheet, RequestInfoSheet } from "./handler-sheets";
import { DecisionLetterSheet, ExGratiaSheet, ReassignSheet, ReferSheet } from "./oversight-sheets";

const TAB_DEFAULTS = { tab: "overview" };
const TABS = ["overview", "evidence", "messages", "activity"] as const;

export function ClaimFile({ id }: { readonly id: string }) {
  const claim = useClaims().find((c) => c.id === id);
  const { requests } = usePayouts();
  const { values, set } = useUrlState(TAB_DEFAULTS);
  const [sheet, setSheet] = useState<SheetId | null>(null);

  if (!claim) {
    return (
      <Empty className="min-h-[50vh]">
        <EmptyHeader>
          <EmptyTitle>
            <h1>Claim {id} not found</h1>
          </EmptyTitle>
          <EmptyDescription>It may have been mistyped, or it was created in another browser.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild variant="outline">
            <Link href="/dashboard/claims">All claims</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  const request = requests.find((r) => r.claimId === claim.id);
  const tab = (TABS as readonly string[]).includes(values.tab) ? values.tab : "overview";
  const sheetProps = (sid: SheetId) => ({
    claim,
    open: sheet === sid,
    onOpenChange: (open: boolean) => setSheet(open ? sid : null),
  });

  return (
    <div className="flex flex-col gap-4 pb-20 md:gap-6 lg:pb-0">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link href="/dashboard/claims">
          <ArrowLeft aria-hidden="true" />
          All claims
        </Link>
      </Button>

      <PageHeader
        title={claim.participantName}
        description={
          <>
            <span className="font-mono tabular-nums">{claim.id}</span> · {claim.type} · {claim.coverType} · handled by{" "}
            {claim.assignedHandlerName ?? "no one"}
          </>
        }
        meta={
          <>
            <StatusBadge status={claim.status} />
            <StatusBadge status={claim.priority} />
            <span
              className={
                isOverSla(claim)
                  ? "font-medium text-rose-700 text-sm dark:text-rose-300"
                  : "text-muted-foreground text-sm"
              }
            >
              {claim.daysOpen} days open{isOverSla(claim) ? ` · over the ${CLAIM_SLA_DAYS}-day SLA` : ""}
            </span>
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Tabs value={tab} onValueChange={(t) => set({ tab: t })} className="min-w-0">
          <TabsList variant="line" className="w-full justify-start overflow-x-auto [scrollbar-width:none]">
            <TabsTrigger value="overview" className="flex-none">
              Overview
            </TabsTrigger>
            <TabsTrigger value="evidence" className="flex-none">
              Evidence
            </TabsTrigger>
            <TabsTrigger value="messages" className="flex-none">
              Messages
            </TabsTrigger>
            <TabsTrigger value="activity" className="flex-none">
              Activity
            </TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="mt-4">
            <OverviewTab claim={claim} />
          </TabsContent>
          <TabsContent value="evidence" className="mt-4">
            <EvidenceTab claim={claim} />
          </TabsContent>
          <TabsContent value="messages" className="mt-4">
            <MessagesTab claim={claim} />
          </TabsContent>
          <TabsContent value="activity" className="mt-4">
            <ActivityTab claim={claim} />
          </TabsContent>
        </Tabs>

        <aside aria-label="Decision" className="hidden lg:sticky lg:top-16 lg:block">
          <DecisionPanel claim={claim} request={request} onOpen={setSheet} />
        </aside>
      </div>

      <MobileActionBar claim={claim} request={request} onOpen={setSheet} />

      {/* Sheets mount fresh on open so forms start from the claim's current values. */}
      {sheet === "approve" ? <ApproveSheet {...sheetProps("approve")} /> : null}
      {sheet === "request-info" ? <RequestInfoSheet {...sheetProps("request-info")} /> : null}
      {sheet === "reject" ? <RejectSheet {...sheetProps("reject")} /> : null}
      {sheet === "reassign" ? <ReassignSheet {...sheetProps("reassign")} /> : null}
      {sheet === "ex-gratia" ? <ExGratiaSheet {...sheetProps("ex-gratia")} /> : null}
      {sheet === "refer" ? <ReferSheet {...sheetProps("refer")} /> : null}
      {sheet === "letter" ? <DecisionLetterSheet {...sheetProps("letter")} /> : null}
    </div>
  );
}

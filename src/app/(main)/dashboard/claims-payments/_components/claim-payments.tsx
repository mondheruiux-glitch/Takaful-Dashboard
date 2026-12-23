"use client";

import Link from "next/link";

import { Download, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePayouts } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { downloadCsv } from "@/lib/csv";
import { formatDateTime, formatGBP } from "@/lib/format";
import { PERIOD_LABEL } from "@/lib/takaful/metrics";

import { exportPayoutQueue } from "../../_components/overview/payout-csv";
import { PageHeader } from "../../_components/page-header";
import { PayoutAction, PayoutStatusBadge } from "../../_components/payout-action";
import { useRowNavigate } from "../../_components/row-click";
import { DemoBadge } from "../../_components/status-badge";
import { WorkQueue } from "../../_components/work-queue";

const URL_DEFAULTS = { q: "", view: "pending" };

export function ClaimPayments() {
  const { queue, audit } = usePayouts();
  const { values, set } = useUrlState(URL_DEFAULTS);
  const rowNavigate = useRowNavigate();
  const needle = values.q.trim().toLowerCase();
  const pending = queue.filter(({ claim }) => `${claim.id} ${claim.participantName}`.toLowerCase().includes(needle));
  const released = audit.filter((a) => a.claimId.toLowerCase().includes(needle));
  const view = values.view === "released" ? "released" : "pending";

  const exportReleased = () =>
    downloadCsv(
      `released-payouts-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Claim", "Reference", "Net (GBP)", "Type", "Released by", "Co-signed by", "When"],
      released.map((a) => [a.claimId, a.reference, a.net, a.kind, a.releasedByName, a.coSignedByName ?? "", a.at]),
    );

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Claim payments"
        description={`Approved claims waiting for payment, and payouts already released · ${PERIOD_LABEL}`}
        meta={<DemoBadge />}
        actions={
          <Button
            variant="outline"
            onClick={() => (view === "pending" ? exportPayoutQueue(pending) : exportReleased())}
            disabled={view === "pending" ? pending.length === 0 : released.length === 0}
          >
            <Download aria-hidden="true" />
            Export CSV
          </Button>
        }
      />

      <Tabs value={view} onValueChange={(v) => set({ view: v })} className="gap-4 md:gap-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <TabsList>
            <TabsTrigger value="pending">
              To release <span className="text-muted-foreground tabular-nums">{queue.length}</span>
            </TabsTrigger>
            <TabsTrigger value="released">
              Released <span className="text-muted-foreground tabular-nums">{audit.length}</span>
            </TabsTrigger>
          </TabsList>
          <InputGroup className="md:max-w-xs">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search payments"
              placeholder="Claim ID or name"
              value={values.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </InputGroup>
        </div>

        <TabsContent
          value={view}
          className="rounded-xl focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
        >
          {view === "pending" ? (
            <WorkQueue
              title="To release"
              description="£10,000 or less: release after confirming. Over £10,000: request a co-signature from a different person."
              items={pending.map(({ claim, net, request }) => ({
                id: claim.id,
                href: `/dashboard/claims/${claim.id}`,
                title: claim.participantName,
                reference: claim.id,
                badges: <PayoutStatusBadge claim={claim} request={request} />,
                detail: claim.exGratia
                  ? `Ex-gratia award · ${claim.exGratia.reason}`
                  : `Gross ${formatGBP(claim.grossAssessedAmount ?? net)} − excess ${formatGBP(claim.excessDeducted ?? 0)}${request ? ` · requested by ${request.requestedByName}` : ""}`,
                amount: formatGBP(net),
                action: <PayoutAction claim={claim} request={request} />,
              }))}
              empty={{
                title: needle ? "No payments match" : "Nothing to release",
                description: needle ? "Try another claim ID or name." : "Approved claims appear here.",
              }}
            />
          ) : (
            <Card className="gap-0 pb-0">
              <CardHeader className="border-b">
                <CardTitle role="heading" aria-level={2} className="font-semibold">
                  Released
                </CardTitle>
                <CardDescription>Recorded in this browser. Newest first.</CardDescription>
              </CardHeader>
              {released.length === 0 ? (
                <p className="px-4 py-10 text-center text-muted-foreground text-sm">No payouts released yet.</p>
              ) : (
                <Table className="**:data-[slot=table-cell]:px-4 **:data-[slot=table-head]:px-4">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Claim</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Signed by</TableHead>
                      <TableHead>When</TableHead>
                      <TableHead className="text-right">Net</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {released.map((a) => (
                      <TableRow
                        key={`${a.claimId}-${a.at}`}
                        className="cursor-pointer"
                        onClick={rowNavigate(`/dashboard/claims/${a.claimId}`)}
                      >
                        <TableCell>
                          <Link
                            href={`/dashboard/claims/${a.claimId}`}
                            className="font-mono text-xs tabular-nums underline-offset-4 hover:underline"
                          >
                            {a.claimId}
                          </Link>
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{a.reference}</TableCell>
                        <TableCell>
                          {a.releasedByName}
                          {a.coSignedByName ? ` + ${a.coSignedByName}` : ""}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{formatDateTime(a.at)}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">{formatGBP(a.net)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

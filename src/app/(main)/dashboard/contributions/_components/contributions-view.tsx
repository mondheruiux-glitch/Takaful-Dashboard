"use client";

import { Download, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useContributions } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { downloadCsv } from "@/lib/csv";
import { formatCount, formatGBP, formatPercent } from "@/lib/format";
import { collectionRate, PERIOD_LABEL } from "@/lib/takaful/metrics";
import { useRole } from "@/stores/role/role-provider";

import { KpiStrip } from "../../_components/kpi-strip";
import { ReportSheet } from "../../_components/overview/failed-debits-card";
import { PageHeader } from "../../_components/page-header";
import { ReconcileAllButton } from "../../_components/reconcile-dialog";
import { StatusBadge } from "../../_components/status-badge";
import { CollectionsChart } from "./collections-chart";
import { ContributionSheet } from "./contribution-sheet";

const URL_DEFAULTS = { q: "", status: "all", open: "", report: "" };
const STATUSES = ["Collected", "Pending", "Failed", "Retried"] as const;

export function ContributionsView() {
  const { can } = useRole();
  const contributions = useContributions();
  const { values, set, reset } = useUrlState(URL_DEFAULTS);
  const needle = values.q.trim().toLowerCase();
  const rows = contributions.filter((c) => {
    if (values.status !== "all" && c.status !== values.status) return false;
    return !needle || `${c.id} ${c.participantName} ${c.certificateId}`.toLowerCase().includes(needle);
  });
  const openContribution = contributions.find((c) => c.id === values.open);
  const reportContribution = contributions.find((c) => c.id === values.report);
  const failing = contributions.filter((c) => c.status === "Failed" || c.status === "Retried");
  const filtersActive = values.q !== "" || values.status !== "all";

  const exportCsv = () =>
    downloadCsv(
      `contributions-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Contribution", "Participant", "Certificate", "Amount (GBP)", "Due", "Collected", "Method", "Status", "Retries"],
      rows.map((c) => [
        c.id,
        c.participantName,
        c.certificateId,
        c.amount,
        c.dueDate,
        c.collectedDate ?? "",
        c.method,
        c.status,
        c.retryCount,
      ]),
    );

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Contributions"
        description={`Direct Debit collections and follow-up · ${PERIOD_LABEL}`}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={rows.length === 0}>
              <Download aria-hidden="true" />
              Export CSV
            </Button>
            {can("reconcile_contributions") ? <ReconcileAllButton /> : null}
          </>
        }
      />

      <KpiStrip
        items={[
          {
            label: "Collected",
            value: formatGBP(collectionRate.collected),
            definition: `Of ${formatGBP(collectionRate.due)} due · ${PERIOD_LABEL}`,
          },
          {
            label: "Collection rate",
            value: formatPercent(collectionRate.value),
            definition: collectionRate.definition,
          },
          {
            label: "Failed by value",
            value: formatGBP(collectionRate.failed),
            definition: `Not collected · ${PERIOD_LABEL}`,
          },
          {
            label: "Needs follow-up",
            value: formatCount(failing.length),
            definition: "Failed or retried, in the sample shown below",
          },
        ]}
      />

      <Card className="gap-0 pb-0">
        <CardHeader className="border-b">
          <CardTitle role="heading" aria-level={2} className="font-semibold">
            Collections
          </CardTitle>
          <CardDescription>Open a row to follow up a failed Direct Debit or reconcile a payment.</CardDescription>
        </CardHeader>
        <div className="flex flex-col gap-2 border-b px-4 py-3 md:flex-row md:items-center">
          <InputGroup className="md:max-w-xs">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search contributions"
              placeholder="ID, name or certificate"
              value={values.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </InputGroup>
          <Select value={values.status} onValueChange={(status) => set({ status })}>
            <SelectTrigger aria-label="Filter by status" className="w-full md:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All statuses</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {filtersActive ? (
            <Button variant="ghost" onClick={() => reset()} className="md:ml-auto">
              <X aria-hidden="true" />
              Clear filters
            </Button>
          ) : null}
        </div>

        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-muted-foreground text-sm">
            No contributions match. Try clearing the filters.
          </p>
        ) : (
          <>
            <ul className="divide-y lg:hidden">
              {rows.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => set({ open: c.id })}
                    className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-muted/50"
                  >
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="truncate font-medium">{c.participantName}</span>
                      <span className="font-mono text-muted-foreground text-xs tabular-nums">{c.certificateId}</span>
                      <StatusBadge status={c.status} />
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <span className="font-medium tabular-nums">{formatGBP(c.amount)}</span>
                      <span className="text-muted-foreground text-xs">Due {c.dueDate}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="hidden lg:block">
              <Table className="**:data-[slot=table-cell]:px-4 **:data-[slot=table-head]:px-4">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Participant</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Due</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="text-right">Retries</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => set({ open: c.id })}
                          className="flex flex-col text-left underline-offset-4 hover:underline focus-visible:underline"
                        >
                          <span className="font-medium">{c.participantName}</span>
                          <span className="font-mono text-muted-foreground text-xs tabular-nums">
                            {c.id} · {c.certificateId}
                          </span>
                        </button>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={c.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">{c.dueDate}</TableCell>
                      <TableCell className="text-muted-foreground">{c.method}</TableCell>
                      <TableCell className="text-right tabular-nums">{c.retryCount}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">{formatGBP(c.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </Card>

      <CollectionsChart />

      {openContribution ? (
        <ContributionSheet
          c={openContribution}
          open
          onOpenChange={(o) => set({ open: o ? openContribution.id : "" })}
          onReport={() => set({ open: "", report: openContribution.id })}
        />
      ) : null}
      {reportContribution ? (
        <ReportSheet
          contribution={reportContribution}
          open
          onOpenChange={(o) => set({ report: o ? reportContribution.id : "" })}
        />
      ) : null}
    </div>
  );
}

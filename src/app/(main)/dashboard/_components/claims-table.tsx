"use client";

import { useMemo, useState } from "react";

import Link from "next/link";

import { type ColumnDef, type PaginationState, type SortingState, useTable } from "@tanstack/react-table";
import { Download, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useUrlState } from "@/hooks/use-url-state";
import { downloadCsv } from "@/lib/csv";
import { type DataTableFeatures, dataTableFeatures } from "@/lib/data-table-features";
import { formatGBP } from "@/lib/format";
import type { ClaimView } from "@/lib/takaful/claim-store";
import { CLAIM_SLA_DAYS, isOverSla, isWithHandler, netPayable, nextActor } from "@/lib/takaful/rules";
import type { ClaimPriority, ClaimStatus } from "@/lib/takaful/types";
import { cn } from "@/lib/utils";

import { DataTable, SortableHeader } from "./data-table";
import { StatusBadge } from "./status-badge";

const STATUSES: readonly ClaimStatus[] = [
  "Submitted",
  "Under Review",
  "Awaiting Information",
  "Approved",
  "Rejected",
  "Paid",
];
const PRIORITIES: readonly ClaimPriority[] = ["Critical", "High", "Medium", "Low"];
const PRIORITY_RANK: Record<ClaimPriority, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

const URL_DEFAULTS = { q: "", status: "all", priority: "all" };

/** The figure that matters for the claim's stage: net once decided, otherwise the amount claimed. */
export function claimAmount(c: ClaimView) {
  return c.status === "Approved" || c.status === "Paid" || c.status === "Rejected" ? netPayable(c) : c.amountClaimed;
}

function AgeCell({ claim }: { readonly claim: ClaimView }) {
  const over = isOverSla(claim);
  return (
    <span className={cn("tabular-nums", over && "font-medium text-rose-700 dark:text-rose-300")}>
      {claim.daysOpen}d{over ? <span className="sr-only"> (over the {CLAIM_SLA_DAYS}-day target)</span> : null}
      {over ? <span aria-hidden="true"> · over SLA</span> : null}
    </span>
  );
}

const columns: ColumnDef<DataTableFeatures, ClaimView>[] = [
  {
    accessorKey: "participantName",
    header: ({ column }) => <SortableHeader column={column} title="Claim" />,
    cell: ({ row }) => (
      <div className="flex min-w-0 flex-col">
        <Link
          href={`/dashboard/claims/${row.original.id}`}
          className="w-fit font-medium underline-offset-4 hover:underline focus-visible:underline"
        >
          {row.original.participantName}
        </Link>
        <span className="text-muted-foreground text-xs">
          <span className="font-mono tabular-nums">{row.original.id}</span> · {row.original.type} ·{" "}
          {row.original.coverType}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    id: "priority",
    accessorFn: (c) => PRIORITY_RANK[c.priority],
    header: ({ column }) => <SortableHeader column={column} title="Priority" />,
    cell: ({ row }) => <StatusBadge status={row.original.priority} />,
  },
  {
    accessorKey: "daysOpen",
    header: ({ column }) => <SortableHeader column={column} title="Age" />,
    cell: ({ row }) => <AgeCell claim={row.original} />,
  },
  {
    id: "next",
    header: "Next",
    cell: ({ row }) => <span className="text-muted-foreground">{nextActor(row.original)}</span>,
  },
  {
    accessorKey: "assignedHandlerName",
    header: "Handler",
    cell: ({ row }) => <span className="text-muted-foreground">{row.original.assignedHandlerName ?? "—"}</span>,
  },
  {
    id: "amount",
    accessorFn: claimAmount,
    header: ({ column }) => (
      <div className="flex justify-end">
        <SortableHeader column={column} title="Amount" align="right" />
      </div>
    ),
    cell: ({ row }) => (
      <div className="text-right font-medium tabular-nums">{formatGBP(claimAmount(row.original))}</div>
    ),
  },
];

interface ClaimsTableProps {
  readonly title: string;
  readonly description: string;
  readonly claims: readonly ClaimView[];
  /** File name prefix for CSV export. */
  readonly exportName: string;
  readonly hideHandler?: boolean;
}

export function ClaimsTable({ title, description, claims, exportName, hideHandler }: ClaimsTableProps) {
  const { values, set, reset } = useUrlState(URL_DEFAULTS);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "priority", desc: false },
    { id: "daysOpen", desc: true },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });

  const filtered = useMemo(() => {
    const needle = values.q.trim().toLowerCase();
    return claims.filter((c) => {
      if (values.status === "over-sla" ? !isOverSla(c) : values.status !== "all" && c.status !== values.status) {
        return false;
      }
      if (values.priority !== "all" && c.priority !== values.priority) return false;
      if (!needle) return true;
      return `${c.id} ${c.participantName} ${c.type} ${c.coverType}`.toLowerCase().includes(needle);
    });
  }, [claims, values.q, values.status, values.priority]);

  const table = useTable({
    features: dataTableFeatures,
    data: filtered as ClaimView[],
    columns,
    state: { sorting, pagination, columnVisibility: { assignedHandlerName: !hideHandler } },
    getRowId: (row) => row.id,
    autoResetPageIndex: false,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  });

  const filtersActive = values.q !== "" || values.status !== "all" || values.priority !== "all";
  const update = (patch: Partial<typeof URL_DEFAULTS>) => {
    set(patch);
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const exportCsv = () =>
    downloadCsv(
      `${exportName}-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Claim",
        "Participant",
        "Type",
        "Cover",
        "Status",
        "Priority",
        "Days open",
        "Handler",
        "Claimed (GBP)",
        "Net (GBP)",
      ],
      table
        .getSortedRowModel()
        .rows.map(({ original: c }) => [
          c.id,
          c.participantName,
          c.type,
          c.coverType,
          c.status,
          c.priority,
          c.daysOpen,
          c.assignedHandlerName ?? "",
          c.amountClaimed,
          c.status === "Approved" || c.status === "Paid" ? netPayable(c) : "",
        ]),
    );

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="border-b has-data-[slot=card-action]:grid-cols-1 md:has-data-[slot=card-action]:grid-cols-[1fr_auto]">
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction className="col-start-1 row-start-auto md:col-start-2 md:row-span-2 md:row-start-1">
          <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
            <Download aria-hidden="true" />
            Export CSV
          </Button>
        </CardAction>
      </CardHeader>

      <div className="flex flex-col gap-2 border-b px-4 py-3 md:flex-row md:items-center">
        <InputGroup className="md:max-w-xs">
          <InputGroupAddon>
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search claims"
            placeholder="Claim ID, name or type"
            value={values.q}
            onChange={(e) => update({ q: e.target.value })}
          />
        </InputGroup>
        <div className="grid grid-cols-2 gap-2 md:flex">
          <Select value={values.status} onValueChange={(status) => update({ status })}>
            <SelectTrigger aria-label="Filter by status" className="w-full md:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="over-sla">Over SLA</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select value={values.priority} onValueChange={(priority) => update({ priority })}>
            <SelectTrigger aria-label="Filter by priority" className="w-full md:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All priorities</SelectItem>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        {filtersActive ? (
          <Button variant="ghost" onClick={() => reset()} className="md:ml-auto">
            <X aria-hidden="true" />
            Clear filters
          </Button>
        ) : null}
      </div>

      <DataTable
        table={table}
        caption={title}
        itemLabel={{ singular: "claim", plural: "claims" }}
        getRowHref={(row) => `/dashboard/claims/${row.original.id}`}
        empty={{
          title: filtersActive ? "No claims match" : "No claims",
          description: filtersActive ? "Try another search or clear the filters." : "Claims will appear here.",
          action: filtersActive ? (
            <Button variant="outline" onClick={() => reset()}>
              Clear filters
            </Button>
          ) : undefined,
        }}
        renderMobileRow={(row) => {
          const c = row.original;
          return (
            <Link href={`/dashboard/claims/${c.id}`} className="flex items-start justify-between gap-3">
              <span className="flex min-w-0 flex-col gap-1">
                <span className="truncate font-medium">{c.participantName}</span>
                <span className="font-mono text-muted-foreground text-xs tabular-nums">{c.id}</span>
                <span className="flex flex-wrap gap-1">
                  <StatusBadge status={c.status} />
                  <StatusBadge status={c.priority} />
                </span>
              </span>
              <span className="flex flex-col items-end gap-1 text-right">
                <span className="font-medium tabular-nums">{formatGBP(claimAmount(c))}</span>
                {isWithHandler(c.status) ? (
                  <span className="text-xs">
                    <AgeCell claim={c} />
                  </span>
                ) : null}
              </span>
            </Link>
          );
        }}
      />
    </Card>
  );
}

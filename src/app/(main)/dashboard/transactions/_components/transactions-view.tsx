"use client";

import Link from "next/link";

import { Download, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLedger } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { isInteractiveTarget } from "../../_components/row-click";
import { downloadCsv } from "@/lib/csv";
import { formatGBP } from "@/lib/format";
import { type LedgerEntry, reconcileOne } from "@/lib/takaful/fund-store";
import { PERIOD_LABEL } from "@/lib/takaful/metrics";
import type { TransactionType } from "@/lib/takaful/types";
import { cn } from "@/lib/utils";
import { useRole } from "@/stores/role/role-provider";

import { PageHeader } from "../../_components/page-header";
import { ReconcileAllButton, ReconcileDialog } from "../../_components/reconcile-dialog";
import { StatusBadge } from "../../_components/status-badge";

const URL_DEFAULTS = { q: "", type: "all", state: "all", open: "" };

const TYPE_LABEL: Record<TransactionType, string> = {
  Contribution: "Contribution",
  ClaimPayment: "Claim payment",
  WakalaFee: "Wakala fee",
  ClaimsReserve: "Claims reserve",
  Surplus: "Surplus",
  Adjustment: "Adjustment",
};

function signed(t: LedgerEntry) {
  return `${t.direction === "Inflow" ? "+" : "−"}${formatGBP(t.amount)}`;
}

function counterparty(t: LedgerEntry) {
  return t.participantName ?? (t.type === "WakalaFee" ? "Takaful UK (operator)" : "Pool");
}

function needsReconcile(t: LedgerEntry) {
  return !t.reconciled && !t.fromPayout;
}

function RowReconcile({ t }: { readonly t: LedgerEntry }) {
  const { actor, can } = useRole();
  if (!can("reconcile_contributions") || !needsReconcile(t)) return null;
  return (
    <ReconcileDialog
      name={counterparty(t)}
      amount={t.amount}
      reference={t.id}
      failed={t.status === "Failed"}
      className="h-10 md:h-7"
      onReconcile={(confirmedReceived) => reconcileOne(actor, t.id, { confirmedReceived })}
    />
  );
}

function TransactionSheet({
  t,
  onOpenChange,
}: {
  readonly t: LedgerEntry;
  readonly onOpenChange: (o: boolean) => void;
}) {
  return (
    <Sheet open onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{TYPE_LABEL[t.type]}</SheetTitle>
          <SheetDescription className="font-mono tabular-nums">{t.id}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4 pb-6">
          <p className={cn("font-semibold text-3xl tabular-nums", t.direction === "Inflow" ? "text-brand-text" : "")}>
            {signed(t)}
          </p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Date</dt>
            <dd className="text-right">{t.date}</dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd className="justify-self-end">
              <StatusBadge status={t.status} />
            </dd>
            <dt className="text-muted-foreground">Counterparty</dt>
            <dd className="text-right">{counterparty(t)}</dd>
            <dt className="text-muted-foreground">Reference</dt>
            <dd className="text-right font-mono text-xs tabular-nums">{t.reference}</dd>
            {t.certificateId ? (
              <>
                <dt className="text-muted-foreground">Certificate</dt>
                <dd className="text-right font-mono text-xs tabular-nums">{t.certificateId}</dd>
              </>
            ) : null}
            {t.claimId ? (
              <>
                <dt className="text-muted-foreground">Claim</dt>
                <dd className="text-right">
                  <Link
                    href={`/dashboard/claims/${t.claimId}`}
                    className="font-mono text-brand-text text-xs underline-offset-4 hover:underline"
                  >
                    {t.claimId}
                  </Link>
                </dd>
              </>
            ) : null}
            <dt className="text-muted-foreground">Reconciled</dt>
            <dd className="text-right">{t.reconciled ? "Yes" : "No"}</dd>
          </dl>
          {t.fromPayout ? (
            <p className="text-muted-foreground text-xs">Recorded by a payout release in this browser.</p>
          ) : null}
          <RowReconcile t={t} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function TransactionsView() {
  const { can } = useRole();
  const ledger = useLedger();
  const { values, set, reset } = useUrlState(URL_DEFAULTS);
  const needle = values.q.trim().toLowerCase();
  const rows = ledger.filter((t) => {
    if (values.type !== "all" && t.type !== values.type) return false;
    if (values.state === "unreconciled" && !needsReconcile(t)) return false;
    return !needle || `${t.id} ${t.reference} ${counterparty(t)} ${t.claimId ?? ""}`.toLowerCase().includes(needle);
  });
  const moneyIn = rows.filter((t) => t.direction === "Inflow").reduce((s, t) => s + t.amount, 0);
  const moneyOut = rows.filter((t) => t.direction === "Outflow").reduce((s, t) => s + t.amount, 0);
  const unreconciled = ledger.filter(needsReconcile).length;
  const open = ledger.find((t) => t.id === values.open);
  const filtersActive = values.q !== "" || values.type !== "all" || values.state !== "all";

  const exportCsv = () =>
    downloadCsv(
      `transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Transaction", "Date", "Type", "Counterparty", "Reference", "Direction", "Amount (GBP)", "Status", "Reconciled"],
      rows.map((t) => [
        t.id,
        t.date,
        TYPE_LABEL[t.type],
        counterparty(t),
        t.reference,
        t.direction,
        t.amount,
        t.status,
        t.reconciled ? "Yes" : "No",
      ]),
    );

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Transactions"
        description={`Treasury cash book · ${PERIOD_LABEL}`}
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

      <Card className="gap-0 pb-0">
        <CardHeader className="border-b">
          <CardTitle role="heading" aria-level={2} className="font-semibold">
            Cash book
          </CardTitle>
          <CardDescription>
            {unreconciled} {unreconciled === 1 ? "entry needs" : "entries need"} reconciling. Failed collections are
            reconciled one at a time.
          </CardDescription>
        </CardHeader>

        <div className="flex flex-col gap-2 border-b px-4 py-3 md:flex-row md:items-center">
          <InputGroup className="md:max-w-xs">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search transactions"
              placeholder="ID, reference, name or claim"
              value={values.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </InputGroup>
          <div className="grid grid-cols-2 gap-2 md:flex">
            <Select value={values.type} onValueChange={(type) => set({ type })}>
              <SelectTrigger aria-label="Filter by type" className="w-full md:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All types</SelectItem>
                  {(Object.keys(TYPE_LABEL) as TransactionType[]).map((k) => (
                    <SelectItem key={k} value={k}>
                      {TYPE_LABEL[k]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select value={values.state} onValueChange={(state) => set({ state })}>
              <SelectTrigger aria-label="Filter by reconciliation" className="w-full md:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All entries</SelectItem>
                  <SelectItem value="unreconciled">Needs reconciling</SelectItem>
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

        <dl className="flex flex-wrap gap-x-8 gap-y-2 border-b px-4 py-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Money in</dt>
            <dd className="font-semibold text-lg tabular-nums">{formatGBP(moneyIn)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Money out</dt>
            <dd className="font-semibold text-lg tabular-nums">−{formatGBP(moneyOut)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Net</dt>
            <dd className="font-semibold text-lg tabular-nums">
              {moneyIn - moneyOut < 0 ? "−" : ""}
              {formatGBP(Math.abs(moneyIn - moneyOut))}
            </dd>
          </div>
        </dl>

        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-muted-foreground text-sm">
            No entries match. Try clearing the filters.
          </p>
        ) : (
          <>
            <ul className="divide-y lg:hidden">
              {rows.map((t) => (
                <li
                  key={t.id}
                  className="flex cursor-pointer items-start justify-between gap-3 px-4 py-3"
                  onClick={(event) => {
                    if (!isInteractiveTarget(event)) set({ open: t.id });
                  }}
                >
                  <button
                    type="button"
                    onClick={() => set({ open: t.id })}
                    className="flex min-w-0 flex-col gap-1 text-left"
                  >
                    <span className="truncate font-medium">{counterparty(t)}</span>
                    <span className="text-muted-foreground text-xs">
                      {t.date} · {TYPE_LABEL[t.type]}
                    </span>
                    <StatusBadge status={t.status} />
                  </button>
                  <span className="flex flex-col items-end gap-2">
                    <span className={cn("font-medium tabular-nums", t.direction === "Inflow" && "text-brand-text")}>
                      {signed(t)}
                    </span>
                    <RowReconcile t={t} />
                  </span>
                </li>
              ))}
            </ul>
            <div className="hidden lg:block">
              <Table className="**:data-[slot=table-cell]:px-4 **:data-[slot=table-head]:px-4">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Date</TableHead>
                    <TableHead>Counterparty</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((t) => (
                    <TableRow
                      key={t.id}
                      className="cursor-pointer"
                      onClick={(event) => {
                        if (!isInteractiveTarget(event)) set({ open: t.id });
                      }}
                    >
                      <TableCell className="whitespace-nowrap text-muted-foreground">{t.date}</TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => set({ open: t.id })}
                          className="flex flex-col text-left underline-offset-4 hover:underline focus-visible:underline"
                        >
                          <span className="font-medium">{counterparty(t)}</span>
                          <span className="font-mono text-muted-foreground text-xs tabular-nums">{t.reference}</span>
                        </button>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{TYPE_LABEL[t.type]}</TableCell>
                      <TableCell>
                        <StatusBadge status={t.status} />
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-medium tabular-nums",
                          t.direction === "Inflow" && "text-brand-text",
                        )}
                      >
                        {signed(t)}
                      </TableCell>
                      <TableCell className="text-right">
                        <RowReconcile t={t} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </Card>

      {open ? <TransactionSheet t={open} onOpenChange={(o) => set({ open: o ? open.id : "" })} /> : null}
    </div>
  );
}

"use client";

import Link from "next/link";

import { Download, Plus, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCertificates } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { useRowNavigate } from "../../_components/row-click";
import { downloadCsv } from "@/lib/csv";
import { formatGBP } from "@/lib/format";
import { useRole } from "@/stores/role/role-provider";

import { KpiStrip } from "../../_components/kpi-strip";
import { PageHeader } from "../../_components/page-header";
import { StatusBadge } from "../../_components/status-badge";

const URL_DEFAULTS = { q: "", status: "all", cover: "all" };
const STATUSES = ["Active", "Expiring", "Pending", "Cancelled"] as const;

export function CertificatesView() {
  const { can } = useRole();
  const certificates = useCertificates();
  const { values, set, reset } = useUrlState(URL_DEFAULTS);
  const rowNavigate = useRowNavigate();
  const needle = values.q.trim().toLowerCase();
  const rows = certificates.filter(
    (c) =>
      (values.status === "all" || c.status === values.status) &&
      (values.cover === "all" || c.coverType === values.cover) &&
      (!needle || `${c.id} ${c.participantName} ${c.propertyAddress}`.toLowerCase().includes(needle)),
  );
  const filtersActive = values.q !== "" || values.status !== "all" || values.cover !== "all";
  const active = certificates.filter((c) => c.status === "Active");
  const avgContribution = active.length ? active.reduce((s, c) => s + c.monthlyContribution, 0) / active.length : 0;

  const exportCsv = () =>
    downloadCsv(
      `certificates-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Certificate",
        "Participant",
        "Property",
        "Cover",
        "Buildings limit",
        "Contents limit",
        "Monthly (GBP)",
        "Start",
        "Renewal",
        "Status",
      ],
      rows.map((c) => [
        c.id,
        c.participantName,
        c.propertyAddress,
        c.coverType,
        c.buildingsLimit,
        c.contentsLimit,
        c.monthlyContribution,
        c.startDate,
        c.renewalDate,
        c.status,
      ]),
    );

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Certificates"
        description="Takaful home cover certificates and their schedules"
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={rows.length === 0}>
              <Download aria-hidden="true" />
              Export CSV
            </Button>
            {can("add_participant") ? (
              <Button asChild>
                <Link href="/dashboard/certificates/new">
                  <Plus aria-hidden="true" />
                  New certificate
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <KpiStrip
        items={[
          { label: "Active", value: String(active.length), definition: "Certificates in this sample" },
          {
            label: "Expiring or pending",
            value: String(certificates.filter((c) => c.status === "Expiring" || c.status === "Pending").length),
            definition: "Need attention",
          },
          {
            label: "Average contribution",
            value: formatGBP(avgContribution, { pence: true }),
            definition: "Monthly, active certificates",
          },
          {
            label: "Total certificates",
            value: String(certificates.length),
            definition: "Including new ones created here",
          },
        ]}
      />

      <Card className="gap-0 pb-0">
        <CardHeader className="border-b">
          <CardTitle role="heading" aria-level={2} className="font-semibold">
            All certificates
          </CardTitle>
          <CardDescription>Open a certificate to see its schedule and claims.</CardDescription>
        </CardHeader>
        <div className="flex flex-col gap-2 border-b px-4 py-3 md:flex-row md:items-center">
          <InputGroup className="md:max-w-xs">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search certificates"
              placeholder="ID, name or address"
              value={values.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </InputGroup>
          <div className="grid grid-cols-2 gap-2 md:flex">
            <Select value={values.status} onValueChange={(status) => set({ status })}>
              <SelectTrigger aria-label="Filter by status" className="w-full md:w-40">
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
            <Select value={values.cover} onValueChange={(cover) => set({ cover })}>
              <SelectTrigger aria-label="Filter by cover" className="w-full md:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All cover</SelectItem>
                  <SelectItem value="Buildings">Buildings</SelectItem>
                  <SelectItem value="Contents">Contents</SelectItem>
                  <SelectItem value="Both">Buildings and contents</SelectItem>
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

        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-muted-foreground text-sm">
            No certificates match. Try clearing the filters.
          </p>
        ) : (
          <>
            <ul className="divide-y lg:hidden">
              {rows.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/dashboard/certificates/${c.id}`}
                    className="flex items-start justify-between gap-3 px-4 py-3"
                  >
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="truncate font-medium">{c.participantName}</span>
                      <span className="font-mono text-muted-foreground text-xs tabular-nums">{c.id}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <StatusBadge status={c.status} />
                      <span className="text-xs tabular-nums">
                        {formatGBP(c.monthlyContribution, { pence: true })}/mo
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="hidden lg:block">
              <Table className="**:data-[slot=table-cell]:px-4 **:data-[slot=table-head]:px-4">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Certificate</TableHead>
                    <TableHead>Cover</TableHead>
                    <TableHead>Renews</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Monthly</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((c) => (
                    <TableRow
                      key={c.id}
                      className="cursor-pointer"
                      onClick={rowNavigate(`/dashboard/certificates/${c.id}`)}
                    >
                      <TableCell>
                        <Link
                          href={`/dashboard/certificates/${c.id}`}
                          className="flex flex-col underline-offset-4 hover:underline focus-visible:underline"
                        >
                          <span className="font-medium">{c.participantName}</span>
                          <span className="text-muted-foreground text-xs">
                            <span className="font-mono tabular-nums">{c.id}</span> · {c.propertyAddress}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {c.coverType === "Both" ? "Buildings and contents" : c.coverType}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{c.renewalDate}</TableCell>
                      <TableCell>
                        <StatusBadge status={c.status} />
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatGBP(c.monthlyContribution, { pence: true })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

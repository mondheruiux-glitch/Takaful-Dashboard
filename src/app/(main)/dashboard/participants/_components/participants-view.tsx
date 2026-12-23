"use client";

import Link from "next/link";

import { Download, Plus, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCertificates, useClaims, useContributions, useParticipants } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { useRowNavigate } from "../../_components/row-click";
import { downloadCsv } from "@/lib/csv";
import { formatCount } from "@/lib/format";
import { ACCOUNT_STATUSES } from "@/lib/takaful/records-store";
import { useRole } from "@/stores/role/role-provider";

import { PageHeader } from "../../_components/page-header";
import { StatusBadge } from "../../_components/status-badge";

const URL_DEFAULTS = { q: "", account: "all", risk: "all" };

export function ParticipantsView() {
  const { can } = useRole();
  const participants = useParticipants();
  const claims = useClaims();
  const contributions = useContributions();
  const certificates = useCertificates();
  const { values, set, reset } = useUrlState(URL_DEFAULTS);
  const rowNavigate = useRowNavigate();
  const needle = values.q.trim().toLowerCase();

  const rows = participants
    .filter((p) => values.account === "all" || (p.accountStatus ?? "Active") === values.account)
    .filter((p) => values.risk === "all" || p.riskRating === values.risk)
    .filter((p) => !needle || `${p.id} ${p.name} ${p.email}`.toLowerCase().includes(needle))
    .map((p) => {
      const contribution = contributions.find((c) => c.participantId === p.id);
      return {
        p,
        claims: claims.filter((c) => c.participantId === p.id).length,
        certificate: certificates.find((c) => c.participantId === p.id),
        dd: contribution?.status ?? "—",
      };
    });
  const filtersActive = values.q !== "" || values.account !== "all" || values.risk !== "all";
  const flagged = participants.filter((p) => (p.accountStatus ?? "Active") !== "Active").length;

  const exportCsv = () =>
    downloadCsv(
      `participants-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Participant", "Name", "Email", "Account", "Risk", "Certificate", "Direct Debit", "Claims"],
      rows.map(({ p, claims: n, certificate, dd }) => [
        p.id,
        p.name,
        p.email,
        p.accountStatus ?? "Active",
        p.riskRating,
        certificate?.id ?? "",
        dd,
        n,
      ]),
    );

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Participants"
        description={`${formatCount(participants.length)} members in this sample · ${formatCount(flagged)} with an account flag`}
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
                  Add member
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <Card className="gap-0 pb-0">
        <CardHeader className="border-b">
          <CardTitle role="heading" aria-level={2} className="font-semibold">
            Members
          </CardTitle>
          <CardDescription>Open a member to see their cover, claims, money and account history.</CardDescription>
        </CardHeader>
        <div className="flex flex-col gap-2 border-b px-4 py-3 md:flex-row md:items-center">
          <InputGroup className="md:max-w-xs">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search participants"
              placeholder="Name, ID or email"
              value={values.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </InputGroup>
          <div className="grid grid-cols-2 gap-2 md:flex">
            <Select value={values.account} onValueChange={(account) => set({ account })}>
              <SelectTrigger aria-label="Filter by account standing" className="w-full md:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All accounts</SelectItem>
                  {ACCOUNT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select value={values.risk} onValueChange={(risk) => set({ risk })}>
              <SelectTrigger aria-label="Filter by risk" className="w-full md:w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All risk</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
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
            No members match. Try clearing the filters.
          </p>
        ) : (
          <>
            <ul className="divide-y lg:hidden">
              {rows.map(({ p, claims: n }) => (
                <li key={p.id}>
                  <Link
                    href={`/dashboard/participants/${p.id}`}
                    className="flex items-start justify-between gap-3 px-4 py-3"
                  >
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="truncate font-medium">{p.name}</span>
                      <span className="font-mono text-muted-foreground text-xs tabular-nums">{p.id}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <StatusBadge status={p.accountStatus ?? "Active"} />
                      <span className="text-muted-foreground text-xs">
                        {n} {n === 1 ? "claim" : "claims"}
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
                    <TableHead>Member</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>Certificate</TableHead>
                    <TableHead>Direct Debit</TableHead>
                    <TableHead className="text-right">Claims</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map(({ p, claims: n, certificate, dd }) => (
                    <TableRow
                      key={p.id}
                      className="cursor-pointer"
                      onClick={rowNavigate(`/dashboard/participants/${p.id}`)}
                    >
                      <TableCell>
                        <Link
                          href={`/dashboard/participants/${p.id}`}
                          className="flex flex-col underline-offset-4 hover:underline focus-visible:underline"
                        >
                          <span className="font-medium">{p.name}</span>
                          <span className="text-muted-foreground text-xs">
                            <span className="font-mono tabular-nums">{p.id}</span> · {p.email}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={p.accountStatus ?? "Active"} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={p.riskRating} />
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">{certificate?.id ?? "—"}</TableCell>
                      <TableCell>{dd === "—" ? "—" : <StatusBadge status={dd} />}</TableCell>
                      <TableCell className="text-right tabular-nums">{n}</TableCell>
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

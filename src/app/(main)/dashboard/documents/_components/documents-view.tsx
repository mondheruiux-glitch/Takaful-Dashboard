"use client";

import Link from "next/link";

import { FileText, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useClaimFiles, useClaims } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { useRowNavigate } from "../../_components/row-click";
import type { ClaimDocument } from "@/lib/takaful/types";

import { KpiStrip } from "../../_components/kpi-strip";
import { PageHeader } from "../../_components/page-header";
import { DemoBadge, StatusBadge } from "../../_components/status-badge";

const URL_DEFAULTS = { q: "", type: "all", status: "all" };
const TYPES: readonly ClaimDocument["type"][] = [
  "Evidence",
  "Photo",
  "Quote",
  "Report",
  "Correspondence",
  "Certificate",
];
const STATUSES: readonly ClaimDocument["status"][] = ["Received", "Awaiting", "Verified", "Rejected"];
const STATUS_LABEL: Record<ClaimDocument["status"], string> = {
  Received: "Received",
  Awaiting: "Awaiting",
  Verified: "Verified",
  Rejected: "Rejected",
};

export function DocumentsView() {
  const { documents } = useClaimFiles();
  const claims = useClaims();
  const { values, set, reset } = useUrlState(URL_DEFAULTS);
  const rowNavigate = useRowNavigate();
  const needle = values.q.trim().toLowerCase();
  const nameFor = (claimId: string) => claims.find((c) => c.id === claimId)?.participantName ?? "—";
  const rows = documents.filter(
    (d) =>
      (values.type === "all" || d.type === values.type) &&
      (values.status === "all" || d.status === values.status) &&
      (!needle || `${d.name} ${d.claimId} ${nameFor(d.claimId)} ${d.uploadedBy}`.toLowerCase().includes(needle)),
  );
  const filtersActive = values.q !== "" || values.type !== "all" || values.status !== "all";
  const waitingOn = claims.filter(
    (c) => c.status === "Awaiting Information" && (c.requestedDocuments?.length ?? 0) > 0,
  );

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Documents"
        description="Evidence, quotes, reports and letters across all claims"
        meta={<DemoBadge />}
      />

      <KpiStrip
        items={[
          { label: "Documents", value: String(documents.length), definition: "On claim files" },
          {
            label: "To verify",
            value: String(documents.filter((d) => d.status === "Received").length),
            definition: "Received, not yet checked",
          },
          {
            label: "Awaiting",
            value: String(documents.filter((d) => d.status === "Awaiting").length),
            definition: "Expected from participants",
          },
          {
            label: "Requests open",
            value: String(waitingOn.length),
            definition: "Claims waiting for requested documents",
          },
        ]}
      />

      <Card className="gap-0 pb-0">
        <CardHeader className="border-b">
          <CardTitle role="heading" aria-level={2} className="font-semibold">
            All documents
          </CardTitle>
          <CardDescription>File names only. No files are attached to download yet.</CardDescription>
        </CardHeader>
        <div className="flex flex-col gap-2 border-b px-4 py-3 md:flex-row md:items-center">
          <InputGroup className="md:max-w-xs">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search documents"
              placeholder="Name, claim or person"
              value={values.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </InputGroup>
          <div className="grid grid-cols-2 gap-2 md:flex">
            <Select value={values.type} onValueChange={(type) => set({ type })}>
              <SelectTrigger aria-label="Filter by type" className="w-full md:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All types</SelectItem>
                  {TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select value={values.status} onValueChange={(status) => set({ status })}>
              <SelectTrigger aria-label="Filter by status" className="w-full md:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All statuses</SelectItem>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATUS_LABEL[s]}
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
        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-muted-foreground text-sm">
            No documents match. Try clearing the filters.
          </p>
        ) : (
          <ul className="divide-y">
            {rows.map((d) => (
              <li
                key={d.id}
                className="flex cursor-pointer items-start gap-3 px-4 py-3 text-sm"
                onClick={rowNavigate(`/dashboard/claims/${d.claimId}?tab=evidence`)}
              >
                <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate font-medium">{d.name}</span>
                  <span className="text-muted-foreground text-xs">
                    {d.type} · {d.uploadedBy} · {d.uploadedDate} ·{" "}
                    <Link
                      href={`/dashboard/claims/${d.claimId}?tab=evidence`}
                      className="font-mono text-brand-text tabular-nums underline-offset-4 hover:underline"
                    >
                      {d.claimId}
                    </Link>{" "}
                    ({nameFor(d.claimId)})
                  </span>
                </span>
                <StatusBadge status={d.status === "Verified" ? "Approved" : d.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

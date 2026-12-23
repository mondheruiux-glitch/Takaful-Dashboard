"use client";

import { useId, useState } from "react";

import { FileText, Lock, Send } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileUpload } from "@/components/file-upload";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useCertificates, useClaimFiles, useParticipants, usePayouts } from "@/hooks/use-takaful";
import { dateSortKey, formatDateTime, formatGBP } from "@/lib/format";
import { addClaimDocuments, addClaimNote, type ClaimView, certificateFor } from "@/lib/takaful/claim-store";
import { netPayable } from "@/lib/takaful/rules";
import type { ClaimDocument } from "@/lib/takaful/types";
import { useRole } from "@/stores/role/role-provider";

import { StatusBadge } from "../../../_components/status-badge";

function Facts({ rows }: { readonly rows: readonly (readonly [string, React.ReactNode])[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium sm:text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ─── Overview ───────────────────────────────────────────────────────────── */

export function OverviewTab({ claim }: { readonly claim: ClaimView }) {
  const cert = certificateFor(claim, useCertificates());
  const participant = useParticipants().find((p) => p.id === claim.participantId);
  const decided = claim.status === "Approved" || claim.status === "Paid";

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={2} className="font-semibold">
            What happened
          </CardTitle>
          <CardDescription>
            Incident {claim.incidentDate} · submitted {claim.submittedDate}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed">{claim.description}</p>
          <Facts
            rows={[
              ["Type", `${claim.type} · ${claim.coverType}`],
              ["Property", claim.propertyAddress],
              [
                "Amount claimed",
                <span key="c" className="tabular-nums">
                  {formatGBP(claim.amountClaimed)}
                </span>,
              ],
              ...(decided
                ? ([
                    [
                      "Gross assessed",
                      <span key="g" className="tabular-nums">
                        {formatGBP(claim.grossAssessedAmount ?? netPayable(claim))}
                      </span>,
                    ],
                    [
                      "Excess",
                      <span key="e" className="tabular-nums">
                        −{formatGBP(claim.excessDeducted ?? 0)}
                      </span>,
                    ],
                    [
                      "Net settlement",
                      <span key="n" className="tabular-nums">
                        {formatGBP(netPayable(claim))}
                      </span>,
                    ],
                  ] as const)
                : []),
              ["Latest", claim.lastActivityNote],
            ]}
          />
          {claim.requestedDocuments &&
          claim.requestedDocuments.length > 0 &&
          claim.status === "Awaiting Information" ? (
            <div className="rounded-lg bg-amber-500/10 p-3 text-sm">
              <p className="font-medium text-amber-900 dark:text-amber-200">Waiting for the participant to send:</p>
              <ul className="mt-1 list-disc pl-5 text-amber-900 dark:text-amber-200">
                {claim.requestedDocuments.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {claim.status === "Rejected" && claim.rejectionReason ? (
            <div className="rounded-lg bg-rose-500/10 p-3 text-rose-900 text-sm dark:text-rose-200">
              <p className="font-medium">Rejected: {claim.rejectionReason}</p>
              {claim.rejectionClause ? <p className="mt-1">{claim.rejectionClause}</p> : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2} className="font-semibold">
              Certificate
            </CardTitle>
            <CardDescription className="font-mono tabular-nums">{claim.certificateId}</CardDescription>
          </CardHeader>
          <CardContent>
            {cert ? (
              <Facts
                rows={[
                  ["Cover", cert.coverType],
                  ["Buildings limit", formatGBP(cert.buildingsLimit)],
                  ["Contents limit", formatGBP(cert.contentsLimit)],
                  ["Compulsory excess", formatGBP(cert.compulsoryExcess)],
                  ["Voluntary excess", formatGBP(cert.voluntaryExcess)],
                  ...(cert.escapeOfWaterExcess !== undefined
                    ? ([["Escape of water excess", formatGBP(cert.escapeOfWaterExcess)]] as const)
                    : []),
                  ...(cert.subsidenceExcess !== undefined
                    ? ([["Subsidence excess", formatGBP(cert.subsidenceExcess)]] as const)
                    : []),
                  ["Renews", cert.renewalDate],
                ]}
              />
            ) : (
              <p className="text-muted-foreground text-sm">No certificate found for this claim.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2} className="font-semibold">
              Participant
            </CardTitle>
            <CardDescription className="font-mono tabular-nums">{claim.participantId}</CardDescription>
          </CardHeader>
          <CardContent>
            {participant ? (
              <Facts
                rows={[
                  ["Name", participant.name],
                  ["Member since", participant.memberSince],
                  ["Risk rating", <StatusBadge key="r" status={participant.riskRating} />],
                  ["Account", <StatusBadge key="a" status={participant.accountStatus ?? "Active"} />],
                  ["Previous claims", String(participant.totalClaims ?? 0)],
                ]}
              />
            ) : (
              <p className="text-muted-foreground text-sm">Participant record not found.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ─── Evidence ───────────────────────────────────────────────────────────── */

const DOC_TYPES: readonly ClaimDocument["type"][] = [
  "Evidence",
  "Photo",
  "Quote",
  "Report",
  "Correspondence",
  "Certificate",
];

export function EvidenceTab({ claim }: { readonly claim: ClaimView }) {
  const { actor, can } = useRole();
  const { documents } = useClaimFiles();
  const docs = documents.filter((d) => d.claimId === claim.id);
  const { run, pending, error } = useAction();
  const [files, setFiles] = useState<File[]>([]);
  const [type, setType] = useState<ClaimDocument["type"]>("Evidence");
  const typeId = useId();

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4">
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Documents
        </CardTitle>
        <CardDescription>
          {docs.length} on file
          {claim.requestedDocuments?.length ? ` · ${claim.requestedDocuments.length} requested` : ""}
        </CardDescription>
      </CardHeader>
      {docs.length === 0 ? (
        <Empty className="py-10">
          <EmptyHeader>
            <EmptyTitle>No documents yet</EmptyTitle>
            <EmptyDescription>Request information from the participant to collect evidence.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="divide-y">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{d.name}</span>
                <span className="text-muted-foreground text-xs">
                  {d.type} · {d.uploadedBy} · {d.uploadedDate} · {d.sizeLabel}
                </span>
              </span>
              <StatusBadge status={d.status === "Verified" ? "Approved" : d.status} />
            </li>
          ))}
        </ul>
      )}
      {can("manage_claim") ? (
        <form
          className="flex flex-col gap-4 border-t px-4 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            const picked = files.map((file) => ({ name: file.name, sizeBytes: file.size }));
            const message = picked.length === 1 ? "Document added." : `${picked.length} documents added.`;
            if (run(() => addClaimDocuments(actor, claim.id, { files: picked, type }), message)) setFiles([]);
          }}
        >
          <FileUpload
            files={files}
            onChange={setFiles}
            title="Add photos, quotes or reports"
            hint="PDF, Word, Excel, CSV or images. Up to 10 files, 10 MB each."
          />
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <Field className="md:w-44">
              <FieldLabel htmlFor={typeId}>Type</FieldLabel>
              <Select value={type} onValueChange={(v) => setType(v as ClaimDocument["type"])}>
                <SelectTrigger id={typeId} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {DOC_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Button type="submit" variant="outline" disabled={pending || files.length === 0}>
              {files.length > 1 ? `Add ${files.length} files` : "Add file"}
            </Button>
          </div>
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}
    </Card>
  );
}

/* ─── Messages ───────────────────────────────────────────────────────────── */

export function MessagesTab({ claim }: { readonly claim: ClaimView }) {
  const { actor, can } = useRole();
  const { notes } = useClaimFiles();
  const canInternal = can("create_internal_notes");
  const canMessage = can("send_participant_message");
  const [text, setText] = useState("");
  const [internal, setInternal] = useState(canInternal);
  const { run, pending, error } = useAction();
  const textId = useId();
  const switchId = useId();

  const visible = notes
    .filter((n) => n.claimId === claim.id && (!n.isInternal || can("view_internal_notes")))
    .sort((a, b) => dateSortKey(b.createdAt) - dateSortKey(a.createdAt));

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4">
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Messages and notes
        </CardTitle>
        <CardDescription>Internal notes are visible to staff only. Newest first.</CardDescription>
      </CardHeader>
      {canInternal || canMessage ? (
        <form
          className="flex flex-col gap-3 border-b px-4 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            const asInternal = canInternal && (internal || !canMessage);
            if (
              run(() => addClaimNote(actor, claim.id, text, asInternal), asInternal ? "Note added." : "Message sent.")
            ) {
              setText("");
            }
          }}
        >
          <Field>
            <FieldLabel htmlFor={textId} className="sr-only">
              {internal ? "Internal note" : "Message to participant"}
            </FieldLabel>
            <Textarea
              id={textId}
              rows={3}
              placeholder={internal ? "Write an internal note…" : `Write to ${claim.participantName}…`}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {canInternal && canMessage ? (
              <Field orientation="horizontal" className="w-auto">
                <Switch id={switchId} checked={internal} onCheckedChange={setInternal} />
                <FieldLabel htmlFor={switchId}>Internal note</FieldLabel>
              </Field>
            ) : (
              <span />
            )}
            <Button type="submit" variant="outline" disabled={pending || !text.trim()}>
              <Send aria-hidden="true" />
              {internal && canInternal ? "Add note" : "Send to participant"}
            </Button>
          </div>
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}
      {visible.length === 0 ? (
        <p className="px-4 py-8 text-center text-muted-foreground text-sm">No messages yet.</p>
      ) : (
        <ol className="divide-y">
          {visible.map((n) => (
            <li key={n.id} className="flex gap-3 px-4 py-4">
              <Avatar className="size-8">
                <AvatarFallback className="text-xs">{n.authorInitials}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <span className="font-medium">{n.authorName}</span>
                  {n.isInternal ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 text-muted-foreground text-xs">
                      <Lock aria-hidden="true" className="size-3" />
                      Internal
                    </span>
                  ) : (
                    <span className="rounded-md bg-blue-500/10 px-1.5 text-blue-800 text-xs dark:text-blue-300">
                      To participant
                    </span>
                  )}
                  <span className="text-muted-foreground text-xs">{formatDateTime(n.createdAt)}</span>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed">{n.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

/* ─── Activity ───────────────────────────────────────────────────────────── */

export function ActivityTab({ claim }: { readonly claim: ClaimView }) {
  const { audit, requests } = usePayouts();
  const events: { at: string; label: string; detail?: string }[] = [
    { at: claim.submittedDate, label: "Claim submitted", detail: `${formatGBP(claim.amountClaimed)} claimed` },
  ];
  if (claim.approvedAt) {
    events.push({
      at: claim.approvedAt,
      label: claim.exGratia ? "Ex-gratia award approved" : "Approved",
      detail: `${formatGBP(netPayable(claim))} net · by ${claim.approvedByName ?? claim.assignedHandlerName ?? "staff"}`,
    });
  }
  if (claim.rejectionDate) events.push({ at: claim.rejectionDate, label: "Rejected", detail: claim.rejectionReason });
  for (const r of requests.filter((r) => r.claimId === claim.id)) {
    events.push({ at: r.requestedAt, label: "Co-signature requested", detail: `by ${r.requestedByName}` });
  }
  for (const a of audit.filter((a) => a.claimId === claim.id)) {
    events.push({
      at: a.at,
      label: a.kind === "dual" ? "Co-signed and released" : "Released",
      detail: `${formatGBP(a.net)} · ${a.reference} · ${a.coSignedByName ? `${a.releasedByName} and ${a.coSignedByName}` : a.releasedByName}`,
    });
  }
  events.sort((a, b) => dateSortKey(b.at) - dateSortKey(a.at));

  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Activity
        </CardTitle>
        <CardDescription>Decisions and payments on this claim. Newest first.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="relative flex flex-col gap-4 border-l pl-5">
          {events.map((e) => (
            <li key={`${e.label}-${e.at}`} className="relative">
              <span
                aria-hidden="true"
                className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-card bg-chart-1"
              />
              <p className="font-medium text-sm">{e.label}</p>
              <p className="text-muted-foreground text-xs">
                {formatDateTime(e.at)}
                {e.detail ? ` · ${e.detail}` : ""}
              </p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

"use client";

import { useId, useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useCertificates } from "@/hooks/use-takaful";
import { formatGBP } from "@/lib/format";
import {
  approveClaim,
  type ClaimView,
  certificateFor,
  rejectClaim,
  requestInformation,
} from "@/lib/takaful/claim-store";
import { STAFF_MEMBERS } from "@/lib/takaful/mock-data";
import { computeSettlement, perilExcessNotice, requiresCoSign } from "@/lib/takaful/rules";
import { useRole } from "@/stores/role/role-provider";

import { ActionSheet } from "./action-sheet";
import { DOCUMENT_REQUEST_PRESETS, REJECTION_GROUNDS } from "./claim-presets";

interface SheetProps {
  readonly claim: ClaimView;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/* ─── Approve ────────────────────────────────────────────────────────────── */

export function ApproveSheet({ claim, open, onOpenChange }: SheetProps) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [gross, setGross] = useState(String(claim.amountClaimed));
  const grossId = useId();
  const cert = certificateFor(claim, useCertificates());
  const amount = Number.parseFloat(gross);
  const settlement = cert ? computeSettlement(Number.isFinite(amount) ? amount : 0, cert) : undefined;
  const perilExcess = cert ? perilExcessNotice(cert, claim.type) : undefined;
  const limit = STAFF_MEMBERS.find((s) => s.name === actor.name)?.dailyApprovalLimit;

  return (
    <ActionSheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) clearError();
      }}
      title="Approve claim"
      description={`${claim.participantName} · ${claim.id} · ${claim.type}`}
      submitLabel={settlement ? `Approve ${formatGBP(settlement.net)} net` : "Approve"}
      pending={pending}
      error={error}
      onSubmit={() =>
        run(
          () => approveClaim(actor, claim.id, amount),
          (r) => `Approved. ${formatGBP(r.value?.net ?? 0)} net sent to Finance.`,
        )
      }
    >
      <Field>
        <FieldLabel htmlFor={grossId}>Assessed repair or replacement cost</FieldLabel>
        <Input
          id={grossId}
          inputMode="decimal"
          value={gross}
          onChange={(e) => setGross(e.target.value.replace(/[^\d.]/g, ""))}
          required
        />
        <FieldDescription>
          Participant claimed {formatGBP(claim.amountClaimed)}. Adjust if the assessment differs.
        </FieldDescription>
      </Field>

      {cert && settlement ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg bg-muted/60 p-3 text-sm">
          <dt className="text-muted-foreground">Gross assessed</dt>
          <dd className="text-right tabular-nums">{formatGBP(settlement.gross)}</dd>
          <dt className="text-muted-foreground">Compulsory excess</dt>
          <dd className="text-right tabular-nums">−{formatGBP(cert.compulsoryExcess)}</dd>
          <dt className="text-muted-foreground">Voluntary excess</dt>
          <dd className="text-right tabular-nums">−{formatGBP(cert.voluntaryExcess)}</dd>
          <dt className="font-medium">Net settlement</dt>
          <dd className="text-right font-semibold tabular-nums">{formatGBP(settlement.net)}</dd>
        </dl>
      ) : (
        <p className="text-destructive text-sm">No certificate is linked, so the excess can’t be calculated.</p>
      )}

      {perilExcess !== undefined ? (
        <p className="rounded-md bg-amber-500/10 px-3 py-2 text-amber-900 text-sm dark:text-amber-200">
          Certificate {claim.certificateId} also lists a {formatGBP(perilExcess)} excess for {claim.type.toLowerCase()}.
          It isn’t applied: whether it replaces or adds to the standard excess is still to be confirmed.
        </p>
      ) : null}
      {limit !== undefined && settlement && settlement.net > limit ? (
        <p className="rounded-md bg-amber-500/10 px-3 py-2 text-amber-900 text-sm dark:text-amber-200">
          This is above your daily approval limit of {formatGBP(limit)}. You can still approve; the escalation rule
          isn’t defined yet.
        </p>
      ) : null}
      {settlement && requiresCoSign(settlement.net) ? (
        <p className="text-muted-foreground text-sm">
          Over £10,000: Finance will request a co-signature before payment.
        </p>
      ) : null}
    </ActionSheet>
  );
}

/* ─── Request information ────────────────────────────────────────────────── */

export function RequestInfoSheet({ claim, open, onOpenChange }: SheetProps) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState(
    `Dear ${claim.participantName}, to assess your ${claim.type.toLowerCase()} claim (${claim.id}) we need the documents below. Please upload them to your portal.`,
  );
  const messageId = useId();

  const toggle = (name: string, on: boolean) =>
    setSelected((list) => (on ? [...list, name] : list.filter((n) => n !== name)));

  return (
    <ActionSheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) clearError();
      }}
      title="Request information"
      description="The claim moves to Awaiting information and the participant gets your message."
      submitLabel={
        selected.length > 0
          ? `Request ${selected.length} document${selected.length === 1 ? "" : "s"}`
          : "Request documents"
      }
      pending={pending}
      error={error}
      onSubmit={() =>
        run(
          () => requestInformation(actor, claim.id, { documents: selected, message }),
          "Request sent to the participant.",
        )
      }
    >
      <FieldSet>
        <FieldLegend variant="label">Documents</FieldLegend>
        <div className="flex flex-col gap-3">
          {DOCUMENT_REQUEST_PRESETS.map((doc) => {
            const id = `doc-${doc.id}`;
            return (
              <Field key={doc.id} orientation="horizontal">
                <Checkbox
                  id={id}
                  checked={selected.includes(doc.name)}
                  onCheckedChange={(v) => toggle(doc.name, v === true)}
                />
                <div className="flex flex-col gap-0.5">
                  <FieldLabel htmlFor={id} className="font-medium">
                    {doc.name}
                  </FieldLabel>
                  <FieldDescription>{doc.description}</FieldDescription>
                </div>
              </Field>
            );
          })}
        </div>
      </FieldSet>
      <Field>
        <FieldLabel htmlFor={messageId}>Message to participant</FieldLabel>
        <Textarea id={messageId} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
    </ActionSheet>
  );
}

/* ─── Reject ─────────────────────────────────────────────────────────────── */

export function RejectSheet({ claim, open, onOpenChange }: SheetProps) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [grounds, setGrounds] = useState<string[]>([]);
  const [explanation, setExplanation] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const explanationId = useId();
  const confirmId = useId();

  const chosen = REJECTION_GROUNDS.filter((g) => grounds.includes(g.id));
  const toggle = (id: string, on: boolean) => {
    const next = on ? [...grounds, id] : grounds.filter((g) => g !== id);
    setGrounds(next);
    // Pre-fill the explanation from the chosen grounds until the handler writes their own.
    const text = REJECTION_GROUNDS.filter((g) => next.includes(g.id))
      .map((g) => g.text)
      .join("\n\n");
    if (!explanation || REJECTION_GROUNDS.some((g) => explanation.includes(g.text))) setExplanation(text);
  };

  return (
    <ActionSheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) clearError();
      }}
      title="Reject claim"
      description={`${claim.participantName} · ${claim.id}. The participant receives the explanation and the decision letter.`}
      submitLabel="Reject claim"
      destructive
      pending={pending}
      error={error}
      onSubmit={() =>
        run(
          () =>
            rejectClaim(actor, claim.id, {
              grounds: chosen.map((g) => g.label),
              clauses: chosen.map((g) => g.clause),
              explanation,
              confirmed,
            }),
          `Claim ${claim.id} rejected.`,
        )
      }
    >
      <FieldSet>
        <FieldLegend variant="label">Grounds</FieldLegend>
        <div className="flex flex-col gap-3">
          {REJECTION_GROUNDS.map((g) => {
            const id = `ground-${g.id}`;
            return (
              <Field key={g.id} orientation="horizontal">
                <Checkbox id={id} checked={grounds.includes(g.id)} onCheckedChange={(v) => toggle(g.id, v === true)} />
                <div className="flex flex-col gap-0.5">
                  <FieldLabel htmlFor={id} className="font-medium">
                    {g.label}
                  </FieldLabel>
                  <FieldDescription>{g.clause}</FieldDescription>
                </div>
              </Field>
            );
          })}
        </div>
      </FieldSet>
      <Field>
        <FieldLabel htmlFor={explanationId}>Explanation to the participant</FieldLabel>
        <Textarea id={explanationId} rows={6} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
        <FieldDescription>Choose grounds above, write your own, or both.</FieldDescription>
      </Field>
      <Field orientation="horizontal">
        <Checkbox id={confirmId} checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} />
        <FieldLabel htmlFor={confirmId}>
          I’ve reviewed the evidence and the certificate terms, and this decision is fair and explained.
        </FieldLabel>
      </Field>
    </ActionSheet>
  );
}

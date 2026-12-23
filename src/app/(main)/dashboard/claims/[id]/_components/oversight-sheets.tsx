"use client";

import { useId, useState } from "react";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { formatGBP } from "@/lib/format";
import {
  awardExGratia,
  CLAIM_HANDLERS,
  type ClaimView,
  reassignClaim,
  referParticipant,
} from "@/lib/takaful/claim-store";
import { CLAIM_REFERRAL_CATEGORIES } from "@/lib/takaful/referral-actions";
import { netPayable, requiresCoSign } from "@/lib/takaful/rules";
import type { ClaimPriority } from "@/lib/takaful/types";
import { useRole } from "@/stores/role/role-provider";

import { ActionSheet } from "./action-sheet";
import { EX_GRATIA_REASONS, RECOMMENDED_ACTIONS, SEVERITIES } from "./claim-presets";

interface SheetProps {
  readonly claim: ClaimView;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

function SimpleSelect({
  id,
  value,
  onChange,
  options,
}: {
  readonly id: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly options: readonly { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

const asOptions = (values: readonly string[]) => values.map((v) => ({ value: v, label: v }));

/* ─── Reassign ───────────────────────────────────────────────────────────── */

export function ReassignSheet({ claim, open, onOpenChange }: SheetProps) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [handlerId, setHandlerId] = useState(claim.assignedHandlerId ?? CLAIM_HANDLERS[0]?.id ?? "");
  const [priority, setPriority] = useState<ClaimPriority>(claim.priority);
  const handlerFieldId = useId();
  const priorityId = useId();

  return (
    <ActionSheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) clearError();
      }}
      title="Reassign claim"
      description={`${claim.participantName} · ${claim.id}. Currently with ${claim.assignedHandlerName ?? "no one"}.`}
      submitLabel="Reassign"
      pending={pending}
      error={error}
      onSubmit={() =>
        run(() => reassignClaim(actor, claim.id, { handlerId, priority }), `Claim ${claim.id} reassigned.`)
      }
    >
      <Field>
        <FieldLabel htmlFor={handlerFieldId}>Handler</FieldLabel>
        <SimpleSelect
          id={handlerFieldId}
          value={handlerId}
          onChange={setHandlerId}
          options={CLAIM_HANDLERS.map((h) => ({ value: h.id, label: `${h.name} · ${h.title}` }))}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={priorityId}>Priority</FieldLabel>
        <SimpleSelect
          id={priorityId}
          value={priority}
          onChange={(v) => setPriority(v as ClaimPriority)}
          options={asOptions(["Critical", "High", "Medium", "Low"])}
        />
      </Field>
    </ActionSheet>
  );
}

/* ─── Ex-gratia ──────────────────────────────────────────────────────────── */

export function ExGratiaSheet({ claim, open, onOpenChange }: SheetProps) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [amount, setAmount] = useState(String(claim.amountClaimed));
  const [reason, setReason] = useState<string>(EX_GRATIA_REASONS[0]);
  const [notes, setNotes] = useState("");
  const amountId = useId();
  const reasonId = useId();
  const notesId = useId();
  const value = Number.parseFloat(amount);

  return (
    <ActionSheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) clearError();
      }}
      title="Award ex-gratia payment"
      description="A goodwill payment outside the policy terms. The claim is approved for this amount with no excess, then paid through the normal payout rules."
      submitLabel={Number.isFinite(value) && value > 0 ? `Award ${formatGBP(value)}` : "Award"}
      pending={pending}
      error={error}
      onSubmit={() =>
        run(
          () => awardExGratia(actor, claim.id, { amount: value, reason, notes }),
          `Ex-gratia award recorded. Sent to Finance.`,
        )
      }
    >
      <Field>
        <FieldLabel htmlFor={amountId}>Amount</FieldLabel>
        <Input
          id={amountId}
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
          required
        />
        <FieldDescription>
          {Number.isFinite(value) && requiresCoSign(value)
            ? "Over £10,000: Finance will need a co-signature before payment."
            : "Finance releases this once approved."}
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={reasonId}>Basis</FieldLabel>
        <SimpleSelect id={reasonId} value={reason} onChange={setReason} options={asOptions(EX_GRATIA_REASONS)} />
      </Field>
      <Field>
        <FieldLabel htmlFor={notesId}>Internal notes (optional)</FieldLabel>
        <Textarea id={notesId} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
    </ActionSheet>
  );
}

/* ─── Refer participant ──────────────────────────────────────────────────── */

export function ReferSheet({ claim, open, onOpenChange }: SheetProps) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [category, setCategory] = useState<string>(CLAIM_REFERRAL_CATEGORIES[1]);
  const [severity, setSeverity] = useState<string>("High");
  const [recommended, setRecommended] = useState<string>("Audit Review");
  const [summary, setSummary] = useState("");
  const [evidence, setEvidence] = useState("");
  const ids = { category: useId(), severity: useId(), recommended: useId(), summary: useId(), evidence: useId() };

  return (
    <ActionSheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) clearError();
      }}
      title="Refer participant to Management"
      description={`${claim.participantName} (${claim.participantId}). Management decides any action; the claim stays as it is.`}
      submitLabel="Send referral"
      pending={pending}
      error={error}
      onSubmit={() =>
        run(
          () =>
            referParticipant(actor, claim.id, {
              category,
              severity,
              recommendedAction: recommended,
              summary,
              evidence,
            }),
          (r) => `Referral ${r.value ?? ""} sent to Management.`,
        )
      }
    >
      <Field>
        <FieldLabel htmlFor={ids.category}>Concern</FieldLabel>
        <SimpleSelect
          id={ids.category}
          value={category}
          onChange={setCategory}
          options={asOptions(CLAIM_REFERRAL_CATEGORIES)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel htmlFor={ids.severity}>Severity</FieldLabel>
          <SimpleSelect id={ids.severity} value={severity} onChange={setSeverity} options={asOptions(SEVERITIES)} />
        </Field>
        <Field>
          <FieldLabel htmlFor={ids.recommended}>Recommended</FieldLabel>
          <SimpleSelect
            id={ids.recommended}
            value={recommended}
            onChange={setRecommended}
            options={asOptions(RECOMMENDED_ACTIONS)}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={ids.summary}>What happened</FieldLabel>
        <Textarea id={ids.summary} rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} required />
      </Field>
      <Field>
        <FieldLabel htmlFor={ids.evidence}>Evidence (optional)</FieldLabel>
        <Textarea id={ids.evidence} rows={3} value={evidence} onChange={(e) => setEvidence(e.target.value)} />
      </Field>
    </ActionSheet>
  );
}

/* ─── Decision letter (read-only) ────────────────────────────────────────── */

export function DecisionLetterSheet({ claim, open, onOpenChange }: SheetProps) {
  const rejected = claim.status === "Rejected";
  const net = netPayable(claim);
  const decidedOn = claim.rejectionDate ?? claim.approvedAt;
  const date = decidedOn
    ? new Date(decidedOn).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : claim.lastActivityDate;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Decision letter</SheetTitle>
          <SheetDescription>
            {claim.id} · {date}
          </SheetDescription>
        </SheetHeader>
        <article className="flex flex-col gap-3 overflow-y-auto px-4 pb-6 text-sm leading-relaxed">
          <p>Dear {claim.participantName},</p>
          {rejected ? (
            <>
              <p>
                We’ve reviewed your {claim.type.toLowerCase()} claim ({claim.id}) and we’re unable to make a payment.
              </p>
              {claim.rejectionNotes ? <p className="whitespace-pre-line">{claim.rejectionNotes}</p> : null}
              {claim.rejectionClause ? (
                <p>
                  <span className="font-medium">Relevant terms:</span> {claim.rejectionClause}
                </p>
              ) : null}
              <p>If you have new evidence, reply through your portal and we’ll look at the claim again.</p>
            </>
          ) : (
            <>
              <p>
                Your {claim.type.toLowerCase()} claim ({claim.id}) has been approved
                {claim.exGratia ? " as a goodwill (ex-gratia) payment" : ""}.
              </p>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg bg-muted/60 p-3">
                {claim.exGratia ? null : (
                  <>
                    <dt className="text-muted-foreground">Assessed cost</dt>
                    <dd className="text-right tabular-nums">{formatGBP(claim.grossAssessedAmount ?? net)}</dd>
                    <dt className="text-muted-foreground">Your excess</dt>
                    <dd className="text-right tabular-nums">−{formatGBP(claim.excessDeducted ?? 0)}</dd>
                  </>
                )}
                <dt className="font-medium">Settlement</dt>
                <dd className="text-right font-semibold tabular-nums">{formatGBP(net)}</dd>
              </dl>
              <p>
                {claim.status === "Paid" && claim.bacsReference
                  ? `This was paid by BACS, reference ${claim.bacsReference}.`
                  : "We’ll pay this to your registered bank account by BACS."}
              </p>
            </>
          )}
          <p>Takaful UK Claims</p>
        </article>
      </SheetContent>
    </Sheet>
  );
}

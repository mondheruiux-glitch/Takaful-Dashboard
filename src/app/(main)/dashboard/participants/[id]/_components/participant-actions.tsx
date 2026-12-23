"use client";

import { useId, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import type { ParticipantView } from "@/lib/takaful/participant-store";
import { ACCOUNT_STATUSES, type AccountStatus, setAccountStanding } from "@/lib/takaful/records-store";
import { CLAIM_REFERRAL_CATEGORIES, referParticipantDirect } from "@/lib/takaful/referral-actions";
import { useRole } from "@/stores/role/role-provider";

import { ActionSheet } from "../../../claims/[id]/_components/action-sheet";

interface SheetProps {
  readonly participant: ParticipantView;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

const STANDING_EFFECT: Record<AccountStatus, string> = {
  Active: "Restores normal cover and payouts.",
  "Warning Issued": "Records a formal warning. Cover continues.",
  "Under Investigation": "Flags the account for review. Cover continues.",
  Frozen: "Stops claim payouts until the account is unfrozen.",
  Suspended: "Suspends membership. Cover stops until reinstated.",
  Banned: "Ends membership permanently.",
};

export function ReferParticipantSheet({ participant, open, onOpenChange }: SheetProps) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [category, setCategory] = useState<string>(CLAIM_REFERRAL_CATEGORIES[0]);
  const [summary, setSummary] = useState("");
  const ids = { category: useId(), summary: useId() };

  return (
    <ActionSheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) clearError();
      }}
      title="Refer to Management"
      description={`${participant.name} (${participant.id}). Management decides any action on the account.`}
      submitLabel="Send referral"
      pending={pending}
      error={error}
      onSubmit={() =>
        run(
          () => referParticipantDirect(actor, participant, { category, summary }),
          (r) => `Referral ${r.value ?? ""} sent to Management.`,
        )
      }
    >
      <Field>
        <FieldLabel htmlFor={ids.category}>Concern</FieldLabel>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger id={ids.category} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {CLAIM_REFERRAL_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor={ids.summary}>What happened</FieldLabel>
        <Textarea id={ids.summary} rows={5} value={summary} onChange={(e) => setSummary(e.target.value)} required />
      </Field>
    </ActionSheet>
  );
}

export function AccountStandingSheet({ participant, open, onOpenChange }: SheetProps) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const current = (participant.accountStatus ?? "Active") as AccountStatus;
  const [status, setStatus] = useState<AccountStatus>(current);
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const ids = { status: useId(), reason: useId() };

  return (
    <>
      <ActionSheet
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next);
          if (!next) clearError();
        }}
        title="Account standing"
        description={`${participant.name} is currently ${current.toLowerCase()}.`}
        submitLabel="Review change"
        pending={pending}
        error={error}
        onSubmit={() => {
          if (status === current) {
            run(() => ({ ok: false, reason: "Choose a different standing." }), "");
            return false;
          }
          if (!reason.trim()) {
            run(() => ({ ok: false, reason: "Give a reason." }), "");
            return false;
          }
          setConfirming(true);
          return false;
        }}
      >
        <Field>
          <FieldLabel htmlFor={ids.status}>New standing</FieldLabel>
          <Select value={status} onValueChange={(v) => setStatus(v as AccountStatus)}>
            <SelectTrigger id={ids.status} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {ACCOUNT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>{STANDING_EFFECT[status]}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={ids.reason}>Reason (required)</FieldLabel>
          <Textarea id={ids.reason} rows={4} value={reason} onChange={(e) => setReason(e.target.value)} required />
        </Field>
      </ActionSheet>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Set {participant.name} to {status.toLowerCase()}?
            </AlertDialogTitle>
            <AlertDialogDescription>{STANDING_EFFECT[status]}</AlertDialogDescription>
          </AlertDialogHeader>
          <p className="rounded-md bg-muted/60 px-3 py-2 text-sm">Reason: {reason}</p>
          <AlertDialogFooter>
            <AlertDialogCancel>Back</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                const ok = run(
                  () => setAccountStanding(actor, participant.id, status, reason),
                  `${participant.name} set to ${status.toLowerCase()}.`,
                );
                setConfirming(false);
                if (ok) onOpenChange(false);
              }}
            >
              Set to {status.toLowerCase()}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

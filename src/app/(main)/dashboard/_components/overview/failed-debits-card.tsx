"use client";

import { useId, useState } from "react";

import { Flag, RotateCw, Send } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useContributions } from "@/hooks/use-takaful";
import { formatDateTime, formatGBP } from "@/lib/format";
import { type ContributionView, retryDirectDebit, sendGraceNotice } from "@/lib/takaful/dd-store";
import { FINANCE_REPORT_CATEGORIES, fileFinanceReport } from "@/lib/takaful/referral-actions";
import { useRole } from "@/stores/role/role-provider";

import { ActionSheet } from "../../claims/[id]/_components/action-sheet";
import { DemoBadge, StatusBadge } from "../status-badge";
import { WorkQueue } from "../work-queue";

export function ConfirmDemo({
  label,
  icon: Icon,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  readonly label: string;
  readonly icon: typeof RotateCw;
  readonly title: string;
  readonly description: string;
  readonly confirmLabel: string;
  readonly onConfirm: () => boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-10 md:h-7">
          <Icon aria-hidden="true" />
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <p className="flex items-center gap-2 text-muted-foreground text-xs">
          <DemoBadge /> Nothing is sent to a bank or the participant.
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              if (onConfirm()) setOpen(false);
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ReportSheet({
  contribution,
  open,
  onOpenChange,
}: {
  readonly contribution: Pick<ContributionView, "participantId" | "participantName" | "certificateId" | "amount"> &
    Partial<Pick<ContributionView, "dueDate" | "retryCount">>;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [category, setCategory] = useState<string>(FINANCE_REPORT_CATEGORIES[0]);
  const [notes, setNotes] = useState(
    contribution.dueDate
      ? `Direct Debit of ${formatGBP(contribution.amount)} due ${contribution.dueDate} failed after ${contribution.retryCount ?? 0} ${contribution.retryCount === 1 ? "retry" : "retries"}.`
      : "",
  );
  const [ref, setRef] = useState(`BACS-${contribution.certificateId}`);
  const ids = { category: useId(), notes: useId(), ref: useId() };

  return (
    <ActionSheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) clearError();
      }}
      title="Report to Management"
      description={`${contribution.participantName} · ${contribution.certificateId}. Management decides any action on the account.`}
      submitLabel="Send report"
      pending={pending}
      error={error}
      onSubmit={() =>
        run(
          () => fileFinanceReport(actor, contribution, { category, notes, auditReference: ref }),
          (r) => `Report ${r.value ?? ""} sent to Management.`,
        )
      }
    >
      <Field>
        <FieldLabel htmlFor={ids.category}>Issue</FieldLabel>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger id={ids.category} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {FINANCE_REPORT_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor={ids.notes}>Details</FieldLabel>
        <Textarea id={ids.notes} rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} required />
      </Field>
      <Field>
        <FieldLabel htmlFor={ids.ref}>Audit reference</FieldLabel>
        <Input id={ids.ref} value={ref} onChange={(e) => setRef(e.target.value)} />
      </Field>
    </ActionSheet>
  );
}

function DebitActions({ c }: { readonly c: ContributionView }) {
  const { actor } = useRole();
  const { run } = useAction();
  const [reporting, setReporting] = useState(false);
  return (
    <div className="flex flex-wrap gap-1.5">
      <ConfirmDemo
        label="Retry"
        icon={RotateCw}
        title={`Retry the ${formatGBP(c.amount)} Direct Debit?`}
        description={`Re-presents ${c.participantName}'s collection through BACS. It stays unpaid until the money arrives and is reconciled.`}
        confirmLabel="Retry collection"
        onConfirm={() => run(() => retryDirectDebit(actor, c.id), `Retry logged for ${c.participantName}.`)}
      />
      <ConfirmDemo
        label="Notice"
        icon={Send}
        title={`Send a grace-period notice to ${c.participantName}?`}
        description="Gives 14 days to pay before cover is affected."
        confirmLabel="Send notice"
        onConfirm={() => run(() => sendGraceNotice(actor, c.id), `Notice logged for ${c.participantName}.`)}
      />
      <Button size="sm" variant="outline" className="h-10 md:h-7" onClick={() => setReporting(true)}>
        <Flag aria-hidden="true" />
        Report
      </Button>
      {reporting ? <ReportSheet contribution={c} open={reporting} onOpenChange={setReporting} /> : null}
    </div>
  );
}

export function FailedDebitsCard({ className }: { readonly className?: string }) {
  const contributions = useContributions();
  const failed = contributions.filter((c) => c.status === "Failed" || c.status === "Retried");

  return (
    <WorkQueue
      className={className}
      title="Failed Direct Debits"
      description="Collections that didn’t clear. A retry doesn’t count as paid until it’s reconciled."
      items={failed.map((c) => ({
        id: c.id,
        title: c.participantName,
        reference: c.certificateId,
        badges: <StatusBadge status={c.status} />,
        detail: [
          `Due ${c.dueDate}`,
          `${c.retryCount} ${c.retryCount === 1 ? "retry" : "retries"}`,
          c.noticeSent ? `notice sent ${formatDateTime(c.noticeSent.at)}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
        amount: formatGBP(c.amount),
        action: <DebitActions c={c} />,
      }))}
      empty={{ title: "All collected", description: "No failed collections this month." }}
    />
  );
}

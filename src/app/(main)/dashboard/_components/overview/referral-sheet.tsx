"use client";

import { useId, useState } from "react";

import Link from "next/link";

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
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { formatGBP } from "@/lib/format";
import type { DisciplinaryReport } from "@/lib/takaful/management-reports";
import {
  FINAL_ACTIONS,
  type FinalAction,
  INTERIM_ACTIONS,
  takeFinalAction,
  takeInterimAction,
} from "@/lib/takaful/referral-actions";
import { useRole } from "@/stores/role/role-provider";

import { StatusBadge } from "../status-badge";

interface ReferralSheetProps {
  readonly report: DisciplinaryReport;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/** Review a compliance referral, take an interim action, or make the final decision. */
export function ReferralSheet({ report, open, onOpenChange }: ReferralSheetProps) {
  const { actor } = useRole();
  const interim = useAction();
  const final = useAction();
  const [interimAction, setInterimAction] = useState<string>(INTERIM_ACTIONS[0].value);
  const [interimNotes, setInterimNotes] = useState("");
  const [finalAction, setFinalAction] = useState<FinalAction>("Dismiss Referral");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const ids = { interimNotes: useId(), reason: useId(), reasonError: useId() };
  const claimId = report.auditReference?.match(/CLM-\d{4}-\d{4}/)?.[0];
  const finalEffect = FINAL_ACTIONS.find((a) => a.value === finalAction)?.effect;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{report.participantName}</SheetTitle>
          <SheetDescription>
            {report.id} · from {report.reporterName} ({report.source === "finance" ? "Finance" : "Claims"}) ·{" "}
            {report.createdAt}
          </SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-6">
          <section className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={report.status} />
              <span className="font-medium text-sm">{report.category}</span>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed">{report.notes}</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted-foreground">Participant</dt>
              <dd className="text-right font-mono tabular-nums">{report.participantId}</dd>
              {report.amount !== undefined ? (
                <>
                  <dt className="text-muted-foreground">Amount</dt>
                  <dd className="text-right tabular-nums">{formatGBP(report.amount)}</dd>
                </>
              ) : null}
              {report.auditReference ? (
                <>
                  <dt className="text-muted-foreground">Reference</dt>
                  <dd className="text-right font-mono text-xs tabular-nums">{report.auditReference}</dd>
                </>
              ) : null}
            </dl>
            {claimId ? (
              <Link
                href={`/dashboard/claims/${claimId}`}
                className="w-fit text-brand-text text-sm underline-offset-4 hover:underline"
              >
                Open claim {claimId}
              </Link>
            ) : null}
            {report.preActionDetails ? (
              <p className="rounded-md bg-amber-500/10 px-3 py-2 text-amber-900 text-sm dark:text-amber-200">
                Interim action: {report.preActionDetails.action} by {report.preActionDetails.takenBy},{" "}
                {report.preActionDetails.date}.
              </p>
            ) : null}
          </section>

          <Separator />

          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              interim.run(
                () => takeInterimAction(actor, report.id, interimAction, interimNotes),
                `${interimAction} applied to ${report.participantName}.`,
              );
            }}
          >
            <FieldSet>
              <FieldLegend>Interim action</FieldLegend>
              <FieldDescription>Protects the pool while the case is open. You can still decide later.</FieldDescription>
              <RadioGroup value={interimAction} onValueChange={setInterimAction}>
                {INTERIM_ACTIONS.map((a) => {
                  const id = `interim-${a.value}`;
                  return (
                    <Field key={a.value} orientation="horizontal">
                      <RadioGroupItem id={id} value={a.value} />
                      <div className="flex flex-col gap-0.5">
                        <FieldLabel htmlFor={id}>{a.value}</FieldLabel>
                        <FieldDescription>{a.effect}</FieldDescription>
                      </div>
                    </Field>
                  );
                })}
              </RadioGroup>
            </FieldSet>
            <Field>
              <FieldLabel htmlFor={ids.interimNotes}>Notes (optional)</FieldLabel>
              <Textarea
                id={ids.interimNotes}
                rows={2}
                value={interimNotes}
                onChange={(e) => setInterimNotes(e.target.value)}
              />
            </Field>
            {interim.error ? (
              <p role="alert" className="text-destructive text-sm">
                {interim.error}
              </p>
            ) : null}
            <Button type="submit" variant="outline" disabled={interim.pending} className="w-fit">
              Apply {interimAction.toLowerCase()}
            </Button>
          </form>

          <Separator />

          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!reason.trim()) {
                final.clearError();
                return;
              }
              setConfirming(true);
            }}
          >
            <FieldSet>
              <FieldLegend>Final decision</FieldLegend>
              <RadioGroup value={finalAction} onValueChange={(v) => setFinalAction(v as FinalAction)}>
                {FINAL_ACTIONS.map((a) => {
                  const id = `final-${a.value}`;
                  return (
                    <Field key={a.value} orientation="horizontal">
                      <RadioGroupItem id={id} value={a.value} />
                      <div className="flex flex-col gap-0.5">
                        <FieldLabel htmlFor={id}>{a.value}</FieldLabel>
                        <FieldDescription>{a.effect}</FieldDescription>
                      </div>
                    </Field>
                  );
                })}
              </RadioGroup>
            </FieldSet>
            <Field data-invalid={!reason.trim() && final.error ? true : undefined}>
              <FieldLabel htmlFor={ids.reason}>Reason (required)</FieldLabel>
              <Textarea
                id={ids.reason}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                aria-describedby={final.error ? ids.reasonError : undefined}
              />
              <FieldDescription>Recorded on the participant’s account.</FieldDescription>
            </Field>
            {final.error ? (
              <p id={ids.reasonError} role="alert" className="text-destructive text-sm">
                {final.error}
              </p>
            ) : null}
            <Button
              type="submit"
              variant={finalAction === "Dismiss Referral" ? "outline" : "destructive"}
              className="w-fit"
              disabled={final.pending}
            >
              {finalAction}…
            </Button>
          </form>
        </div>

        <AlertDialog open={confirming} onOpenChange={setConfirming}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {finalAction} for {report.participantName}?
              </AlertDialogTitle>
              <AlertDialogDescription>
                {finalEffect} This closes referral {report.id}.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <p className="rounded-md bg-muted/60 px-3 py-2 text-sm">Reason: {reason}</p>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  const ok = final.run(
                    () => takeFinalAction(actor, report.id, finalAction, reason),
                    `${finalAction}: ${report.participantName}.`,
                  );
                  setConfirming(false);
                  if (ok) onOpenChange(false);
                }}
              >
                {finalAction}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  );
}

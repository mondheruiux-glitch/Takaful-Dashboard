"use client";

import { useId, useState } from "react";

import { CheckCheck } from "lucide-react";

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
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { useAction } from "@/hooks/use-action";
import { formatGBP } from "@/lib/format";
import { reconcileAllPending } from "@/lib/takaful/fund-store";
import { useRole } from "@/stores/role/role-provider";

interface ReconcileDialogProps {
  readonly name: string;
  readonly amount: number;
  readonly reference: string;
  /** Failed collections need explicit confirmation that the money arrived another way. */
  readonly failed: boolean;
  readonly onReconcile: (confirmedReceived: boolean) => { ok: true; value?: unknown } | { ok: false; reason: string };
  readonly size?: "sm" | "default";
  readonly className?: string;
}

/** Confirm a single reconciliation. Marks the matching contribution collected. */
export function ReconcileDialog({
  name,
  amount,
  reference,
  failed,
  onReconcile,
  size = "sm",
  className,
}: ReconcileDialogProps) {
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const { run, pending, error, clearError } = useAction();
  const checkId = useId();

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setConfirmed(false);
          clearError();
        }
      }}
    >
      <AlertDialogTrigger asChild>
        <Button size={size} variant="outline" className={className}>
          <CheckCheck aria-hidden="true" />
          Reconcile
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Reconcile {formatGBP(amount)} from {name}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Marks {reference} as matched to the bank statement and the contribution as collected.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {failed ? (
          <Field orientation="horizontal" className="rounded-md bg-amber-500/10 p-3">
            <Checkbox id={checkId} checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} />
            <FieldLabel htmlFor={checkId} className="text-amber-900 dark:text-amber-200">
              This Direct Debit failed. I’ve confirmed the money arrived another way (card or bank transfer).
            </FieldLabel>
          </Field>
        ) : null}
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending || (failed && !confirmed)}
            onClick={(e) => {
              e.preventDefault();
              if (run(() => onReconcile(confirmed), `${reference} reconciled. Contribution marked collected.`)) {
                setOpen(false);
              }
            }}
          >
            Reconcile
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Reconcile every pending ledger entry except failed collections. */
export function ReconcileAllButton() {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) clearError();
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="outline">
          <CheckCheck aria-hidden="true" />
          Reconcile all pending
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reconcile every pending entry?</AlertDialogTitle>
          <AlertDialogDescription>
            Matches pending ledger entries to the bank statement. Failed Direct Debits are skipped — reconcile those one
            at a time once you’ve confirmed the money arrived.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            onClick={(e) => {
              e.preventDefault();
              const ok = run(
                () => reconcileAllPending(actor),
                (r) =>
                  `Reconciled ${r.value?.reconciled ?? 0}. Skipped ${r.value?.skippedFailed ?? 0} failed collection${r.value?.skippedFailed === 1 ? "" : "s"}.`,
              );
              if (ok) setOpen(false);
            }}
          >
            Reconcile pending
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

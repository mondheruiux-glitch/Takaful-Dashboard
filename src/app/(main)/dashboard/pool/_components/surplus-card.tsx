"use client";

import { useState } from "react";

import { Gift } from "lucide-react";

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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { useSurplus } from "@/hooks/use-takaful";
import { formatCount, formatDateTime, formatGBP } from "@/lib/format";
import { distributeSurplus, SURPLUS_METHODS, type SurplusMethod } from "@/lib/takaful/fund-store";
import { DEMO_SURPLUS } from "@/lib/takaful/metrics";
import { useRole } from "@/stores/role/role-provider";

import { DemoBadge } from "../../_components/status-badge";

const perMember = DEMO_SURPLUS.amount / DEMO_SURPLUS.eligibleMembers;

export function SurplusCard() {
  const { actor, can } = useRole();
  const distribution = useSurplus();
  const { run, pending, error, clearError } = useAction();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [method, setMethod] = useState<SurplusMethod>("cash");
  const chosen = SURPLUS_METHODS.find((m) => m.value === method);
  const recorded = distribution ? SURPLUS_METHODS.find((m) => m.value === distribution.method) : undefined;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="flex items-center gap-2 font-semibold">
          <Gift aria-hidden="true" className="size-4" />
          Year-end surplus
        </CardTitle>
        <CardDescription>
          Claims were lower than contributions. The surplus belongs to members who didn’t claim.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-3 gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Surplus</dt>
            <dd className="font-semibold text-lg tabular-nums">{formatGBP(DEMO_SURPLUS.amount)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Eligible members</dt>
            <dd className="font-semibold text-lg tabular-nums">{formatCount(DEMO_SURPLUS.eligibleMembers)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Per member</dt>
            <dd className="font-semibold text-lg tabular-nums">{formatGBP(perMember, { pence: true })}</dd>
          </div>
        </dl>
        <p className="flex items-center gap-2 text-muted-foreground text-xs">
          <DemoBadge /> Figures are estimates for FY 2026.
        </p>

        {distribution && recorded ? (
          <p className="rounded-md bg-emerald-500/10 px-3 py-2 text-emerald-900 text-sm dark:text-emerald-200">
            Distribution recorded: {recorded.label.toLowerCase()} by {distribution.byName},{" "}
            {formatDateTime(distribution.at)}.
          </p>
        ) : null}
        {!distribution && can("release_claim_payment") ? (
          <Button className="w-fit" onClick={() => setOpen(true)}>
            Distribute surplus
          </Button>
        ) : null}
        {!(distribution || can("release_claim_payment")) ? (
          <p className="text-muted-foreground text-sm">Finance decides how the surplus is distributed.</p>
        ) : null}
      </CardContent>

      <Sheet
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) clearError();
        }}
      >
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Distribute {formatGBP(DEMO_SURPLUS.amount)}</SheetTitle>
            <SheetDescription>
              {formatGBP(perMember, { pence: true })} each to {formatCount(DEMO_SURPLUS.eligibleMembers)} members who
              didn’t claim this year.
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 px-4">
            <FieldSet>
              <FieldLegend variant="label">Method</FieldLegend>
              <RadioGroup value={method} onValueChange={(v) => setMethod(v as SurplusMethod)}>
                {SURPLUS_METHODS.map((m) => {
                  const id = `surplus-${m.value}`;
                  return (
                    <Field key={m.value} orientation="horizontal">
                      <RadioGroupItem id={id} value={m.value} />
                      <div className="flex flex-col gap-0.5">
                        <FieldLabel htmlFor={id}>{m.label}</FieldLabel>
                        <FieldDescription>{m.detail}</FieldDescription>
                      </div>
                    </Field>
                  );
                })}
              </RadioGroup>
            </FieldSet>
            {error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}
          </div>
          <SheetFooter>
            <Button onClick={() => setConfirming(true)}>Continue</Button>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Record a {chosen?.label.toLowerCase()} distribution?</AlertDialogTitle>
            <AlertDialogDescription>
              {formatGBP(DEMO_SURPLUS.amount)} across {formatCount(DEMO_SURPLUS.eligibleMembers)} members. This can only
              be recorded once.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <p className="flex items-center gap-2 text-muted-foreground text-xs">
            <DemoBadge /> No payments are made. The decision is recorded in this browser.
          </p>
          <AlertDialogFooter>
            <AlertDialogCancel>Back</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={(e) => {
                e.preventDefault();
                const ok = run(
                  () =>
                    distributeSurplus(actor, {
                      method,
                      amount: DEMO_SURPLUS.amount,
                      members: DEMO_SURPLUS.eligibleMembers,
                    }),
                  "Surplus distribution recorded.",
                );
                setConfirming(false);
                if (ok) setOpen(false);
              }}
            >
              Record distribution
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

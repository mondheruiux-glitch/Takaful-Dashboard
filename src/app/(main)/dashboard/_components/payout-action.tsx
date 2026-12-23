"use client";

import { useId, useState } from "react";

import { Banknote, KeyRound, Send } from "lucide-react";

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
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { useParticipants } from "@/hooks/use-takaful";
import { formatGBP } from "@/lib/format";
import type { ClaimView } from "@/lib/takaful/claim-store";
import { coSignPayout, releasePayout, requestCoSign } from "@/lib/takaful/payout-store";
import {
  accountBlocksPayout,
  bacsReference,
  netPayable,
  type PayoutRequest,
  requiresCoSign,
} from "@/lib/takaful/rules";
import { useRole } from "@/stores/role/role-provider";

import { DemoBadge, StatusBadge } from "./status-badge";

interface PayoutActionProps {
  readonly claim: ClaimView;
  readonly request?: PayoutRequest;
  readonly size?: "sm" | "default";
}

function Breakdown({ claim }: { readonly claim: ClaimView }) {
  const net = netPayable(claim);
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg bg-muted/60 p-3 text-sm">
      <dt className="text-muted-foreground">Participant</dt>
      <dd className="text-right font-medium">{claim.participantName}</dd>
      <dt className="text-muted-foreground">Claim</dt>
      <dd className="text-right font-mono tabular-nums">{claim.id}</dd>
      {claim.exGratia ? (
        <>
          <dt className="text-muted-foreground">Ex-gratia award</dt>
          <dd className="text-right tabular-nums">{formatGBP(claim.exGratia.amount)}</dd>
        </>
      ) : (
        <>
          <dt className="text-muted-foreground">Gross assessed</dt>
          <dd className="text-right tabular-nums">{formatGBP(claim.grossAssessedAmount ?? net)}</dd>
          <dt className="text-muted-foreground">Excess</dt>
          <dd className="text-right tabular-nums">−{formatGBP(claim.excessDeducted ?? 0)}</dd>
        </>
      )}
      <dt className="font-medium">Net payout</dt>
      <dd className="text-right font-semibold tabular-nums">{formatGBP(net)}</dd>
    </dl>
  );
}

/**
 * The one payout control for a claim, chosen by role and state:
 * release (≤ £10,000), request co-sign (> £10,000), or co-sign (a different person, with PIN).
 */
export function PayoutAction({ claim, request, size = "sm" }: PayoutActionProps) {
  const { actor, can } = useRole();
  const net = netPayable(claim);
  const dual = requiresCoSign(net);
  const canRelease = can("release_claim_payment");
  const canCoSign = can("cosign_claim_payment");
  const standing = useParticipants().find((p) => p.id === claim.participantId)?.accountStatus;

  if (claim.status !== "Approved" || claim.released || net <= 0) return null;

  if (accountBlocksPayout(standing)) {
    return (
      <span className="font-medium text-rose-700 text-xs dark:text-rose-300">
        Blocked: account {standing?.toLowerCase()}
      </span>
    );
  }

  if (!dual) {
    return canRelease ? <ReleaseButton claim={claim} size={size} /> : <Waiting text="With Finance" />;
  }

  if (!request) {
    return canRelease ? <RequestButton claim={claim} size={size} /> : <Waiting text="Awaiting Finance request" />;
  }

  if (request.requestedById === actor.id) {
    return <Waiting text="Waiting for a co-signer" />;
  }

  return canCoSign ? (
    <CoSignSheet claim={claim} request={request} size={size} />
  ) : (
    <Waiting text={`Requested by ${request.requestedByName}`} />
  );
}

function Waiting({ text }: { readonly text: string }) {
  return <span className="text-muted-foreground text-xs">{text}</span>;
}

function ReleaseButton({ claim, size }: { readonly claim: ClaimView; readonly size: "sm" | "default" }) {
  const { actor } = useRole();
  const { run, pending, error } = useAction();
  const [open, setOpen] = useState(false);
  const net = netPayable(claim);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button size={size}>
          <Banknote aria-hidden="true" />
          Release {formatGBP(net)}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Release {formatGBP(net)} to {claim.participantName}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            The claim will be marked Paid with reference {bacsReference(claim.id, false)}. This can’t be undone here.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Breakdown claim={claim} />
        <p className="flex items-center gap-2 text-muted-foreground text-xs">
          <DemoBadge /> No money is sent. The release is recorded in this browser.
        </p>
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
                () => releasePayout(actor, claim.id),
                (r) => `${formatGBP(net)} released to ${claim.participantName}. Ref ${r.reference ?? ""}`,
              );
              if (ok) setOpen(false);
            }}
          >
            Release {formatGBP(net)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RequestButton({ claim, size }: { readonly claim: ClaimView; readonly size: "sm" | "default" }) {
  const { actor } = useRole();
  const { run, pending, error } = useAction();
  const [open, setOpen] = useState(false);
  const net = netPayable(claim);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button size={size} variant="outline">
          <Send aria-hidden="true" />
          Request co-sign
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Request a co-signature for {formatGBP(net)}?</AlertDialogTitle>
          <AlertDialogDescription>
            Payouts over £10,000 need a second person. Management or a Super Admin other than you will co-sign before
            it’s released.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Breakdown claim={claim} />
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
              const ok = run(() => requestCoSign(actor, claim.id), `Co-signature requested for ${claim.id}.`);
              if (ok) setOpen(false);
            }}
          >
            Request co-sign
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CoSignSheet({
  claim,
  request,
  size,
}: {
  readonly claim: ClaimView;
  readonly request: PayoutRequest;
  readonly size: "sm" | "default";
}) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const pinId = useId();
  const errorId = useId();
  const net = netPayable(claim);

  const close = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setPin("");
      clearError();
    }
  };

  return (
    <Sheet open={open} onOpenChange={close}>
      <SheetTrigger asChild>
        <Button size={size}>
          <KeyRound aria-hidden="true" />
          Co-sign {formatGBP(net)}
        </Button>
      </SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form
          className="flex h-full flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            const ok = run(
              () => coSignPayout(actor, claim.id, pin),
              (r) => `Co-signed. ${formatGBP(net)} released to ${claim.participantName}. Ref ${r.reference ?? ""}`,
            );
            if (ok) close(false);
          }}
        >
          <SheetHeader>
            <SheetTitle>Co-sign payout</SheetTitle>
            <SheetDescription>
              {request.requestedByName} requested this payout. Your signature releases it.
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4">
            <Breakdown claim={claim} />
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor={pinId}>Your clearance PIN</FieldLabel>
              <Input
                id={pinId}
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                required
              />
              <FieldDescription>4–6 digits. Checked for format only and never saved.</FieldDescription>
              {error ? <FieldError id={errorId}>{error}</FieldError> : null}
            </Field>
            <p className="flex items-center gap-2 text-muted-foreground text-xs">
              <DemoBadge /> No money is sent. Reference {bacsReference(claim.id, true)}.
            </p>
          </div>
          <SheetFooter>
            <Button type="submit" disabled={pending}>
              Co-sign and release {formatGBP(net)}
            </Button>
            <Button type="button" variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

/** Payout state for queue rows: blocked, ready, or waiting for a co-signature. */
export function PayoutStatusBadge({ claim, request }: { readonly claim: ClaimView; readonly request?: PayoutRequest }) {
  const standing = useParticipants().find((p) => p.id === claim.participantId)?.accountStatus;
  if (accountBlocksPayout(standing)) return <StatusBadge status="Blocked" tone="danger" />;
  if (!requiresCoSign(netPayable(claim))) return <StatusBadge status="Ready" tone="success" />;
  return <StatusBadge status={request ? "Awaiting co-sign" : "Needs co-sign"} tone="warning" />;
}

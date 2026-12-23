"use client";

import { useState } from "react";

import { CircleCheck, CircleX } from "lucide-react";

import { formatGBP } from "@/lib/format";
import { actorForRole, ROLE_LABELS, type StaffRole } from "@/lib/takaful/actors";
import { canCoSign, canRelease, type RuleResult, requiresCoSign } from "@/lib/takaful/rules";
import { cn } from "@/lib/utils";

const AMOUNTS = [3_900, 10_000, 10_000.01, 13_900] as const;
const SIGNERS = ["claim_handler", "finance", "management", "super_admin"] as const satisfies readonly StaffRole[];

const amira = actorForRole("finance");

/** Runs the dashboard's own payout rules, so the case study can't drift from the product. */
function check(net: number, signer: StaffRole): RuleResult {
  const claim = { id: "CLM-DEMO", status: "Approved", netSettlementAmount: net } as const;
  if (!requiresCoSign(net)) return canRelease(amira, { claim, releasedIds: [] });
  return canCoSign(actorForRole(signer), {
    claim,
    releasedIds: [],
    pin: "0000",
    request: {
      claimId: claim.id,
      requestedById: amira.id,
      requestedByName: amira.name,
      requestedAt: "",
      net,
    },
  });
}

function Choice({
  name,
  label,
  checked,
  disabled,
  onSelect,
}: {
  readonly name: string;
  readonly label: string;
  readonly checked: boolean;
  readonly disabled?: boolean;
  readonly onSelect: () => void;
}) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-input px-3 text-center font-medium text-sm tabular-nums has-focus-visible:outline-2 has-focus-visible:outline-ring has-focus-visible:outline-offset-2",
        checked ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
        disabled && "cursor-not-allowed border-border bg-muted text-muted-foreground",
      )}
    >
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onSelect} className="sr-only" />
      {label}
    </label>
  );
}

export function SignOffDemo() {
  const [net, setNet] = useState<number>(13_900);
  const [signer, setSigner] = useState<StaffRole>("finance");
  const dual = requiresCoSign(net);
  const result = check(net, signer);
  const approved = dual
    ? `${actorForRole(signer).name} co-signs. ${formatGBP(net)} is released.`
    : `One confirmation from Amira releases ${formatGBP(net)}.`;

  return (
    <div className="rounded-xl bg-card p-5 text-foreground sm:p-6">
      <p className="text-muted-foreground text-sm">Amira in Finance wants to pay a claim. Try to get it released.</p>
      <fieldset className="mt-5">
        <legend className="mb-2 font-semibold text-sm">Payout amount</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {AMOUNTS.map((amount) => (
            <Choice
              key={amount}
              name="case-study-amount"
              label={formatGBP(amount)}
              checked={net === amount}
              onSelect={() => setNet(amount)}
            />
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-5" disabled={!dual}>
        <legend className="mb-2 font-semibold text-sm">
          {dual ? "Who signs second?" : "Who signs second? Not needed at this amount"}
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {SIGNERS.map((role) => (
            <Choice
              key={role}
              name="case-study-signer"
              label={role === "finance" ? "Amira again" : ROLE_LABELS[role]}
              checked={dual && signer === role}
              disabled={!dual}
              onSelect={() => setSigner(role)}
            />
          ))}
        </div>
      </fieldset>
      <p
        role="status"
        className={cn(
          "mt-5 flex min-h-16 items-center gap-3 rounded-lg px-4 py-3 font-medium",
          result.ok ? "bg-emerald-100 text-emerald-950" : "bg-rose-100 text-rose-950",
        )}
      >
        {result.ok ? (
          <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
        ) : (
          <CircleX aria-hidden="true" className="size-5 shrink-0" />
        )}
        {result.ok ? approved : `Refused. ${result.reason}`}
      </p>
      <p className="mt-3 text-muted-foreground text-xs">This runs the same rules as the dashboard. No money is sent.</p>
    </div>
  );
}

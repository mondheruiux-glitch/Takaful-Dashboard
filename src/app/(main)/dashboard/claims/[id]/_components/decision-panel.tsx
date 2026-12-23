"use client";

import { Check, FileText, MoreHorizontal, RotateCcw } from "lucide-react";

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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAction } from "@/hooks/use-action";
import { formatGBP } from "@/lib/format";
import { type ClaimView, reopenClaim } from "@/lib/takaful/claim-store";
import type { Permission } from "@/lib/takaful/permissions";
import { isWithHandler, netPayable, nextActor, type PayoutRequest, requiresCoSign } from "@/lib/takaful/rules";
import { useRole } from "@/stores/role/role-provider";

import { PayoutAction } from "../../../_components/payout-action";
import { StatusBadge } from "../../../_components/status-badge";

export type SheetId = "approve" | "request-info" | "reject" | "reassign" | "ex-gratia" | "refer" | "letter";

interface ActionItem {
  readonly id: SheetId;
  readonly label: string;
}

export interface ClaimActions {
  readonly primary?: ActionItem;
  readonly secondary: readonly (ActionItem & { readonly destructive?: boolean })[];
  readonly more: readonly ActionItem[];
  readonly canReopen: boolean;
}

/** The actions this role can take on this claim right now. */
export function claimActions(claim: ClaimView, can: (p: Permission) => boolean): ClaimActions {
  const open = isWithHandler(claim.status);
  const decided = claim.status === "Approved" || claim.status === "Paid" || claim.status === "Rejected";
  const more: ActionItem[] = [];
  if (open && can("reassign_claim")) more.push({ id: "reassign", label: "Reassign handler or priority" });
  if (!decided && can("authorize_ex_gratia")) more.push({ id: "ex-gratia", label: "Award ex-gratia payment" });
  if (can("flag_participant")) more.push({ id: "refer", label: "Refer participant to Management" });

  if (open && can("approve_claim")) {
    return {
      primary: { id: "approve", label: "Approve" },
      secondary: [
        { id: "request-info", label: "Request information" },
        { id: "reject", label: "Reject", destructive: true },
      ],
      more,
      canReopen: false,
    };
  }
  return {
    secondary: decided ? [{ id: "letter", label: "Decision letter" }] : [],
    more,
    canReopen: claim.status === "Rejected" && can("manage_claim"),
  };
}

function ReopenButton({ claim }: { readonly claim: ClaimView }) {
  const { actor } = useRole();
  const { run, pending } = useAction();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="w-full">
          <RotateCcw aria-hidden="true" />
          Reopen claim
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reopen {claim.id}?</AlertDialogTitle>
          <AlertDialogDescription>
            The rejection is withdrawn and the claim goes back to Under review with you.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            onClick={() => run(() => reopenClaim(actor, claim.id), "Claim reopened.")}
          >
            Reopen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function MoreMenu({
  items,
  onOpen,
}: {
  readonly items: readonly ActionItem[];
  readonly onOpen: (id: SheetId) => void;
}) {
  if (items.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" aria-label="More actions" className="shrink-0">
          <MoreHorizontal aria-hidden="true" />
          <span className="lg:hidden">More</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {items.map((item) => (
          <DropdownMenuItem key={item.id} onSelect={() => onOpen(item.id)}>
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function payoutNote(net: number, request: PayoutRequest | undefined) {
  if (!requiresCoSign(net)) return "Ready for Finance to release.";
  if (request) return `Co-sign requested by ${request.requestedByName}.`;
  return "Over £10,000: needs a Finance request and a co-signature.";
}

interface DecisionProps {
  readonly claim: ClaimView;
  readonly request?: PayoutRequest;
  readonly onOpen: (id: SheetId) => void;
}

/** Sticky side panel on large screens: status, money and the actions for this role. */
export function DecisionPanel({ claim, request, onOpen }: DecisionProps) {
  const { can } = useRole();
  const actions = claimActions(claim, can);
  const net = netPayable(claim);
  const showMoney = claim.status === "Approved" || claim.status === "Paid";

  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Decision
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Status</dt>
          <dd className="justify-self-end">
            <StatusBadge status={claim.status} />
          </dd>
          <dt className="text-muted-foreground">Next</dt>
          <dd className="justify-self-end font-medium">{nextActor(claim)}</dd>
          <dt className="text-muted-foreground">Claimed</dt>
          <dd className="justify-self-end tabular-nums">{formatGBP(claim.amountClaimed)}</dd>
          {showMoney ? (
            <>
              <dt className="text-muted-foreground">Net payout</dt>
              <dd className="justify-self-end font-semibold tabular-nums">{formatGBP(net)}</dd>
            </>
          ) : null}
          {claim.bacsReference && claim.status === "Paid" ? (
            <>
              <dt className="text-muted-foreground">Reference</dt>
              <dd className="justify-self-end font-mono text-xs tabular-nums">{claim.bacsReference}</dd>
            </>
          ) : null}
        </dl>

        {claim.status === "Approved" ? (
          <div className="flex flex-col gap-2 rounded-lg border p-3">
            <p className="text-sm">{payoutNote(net, request)}</p>
            <PayoutAction claim={claim} request={request} size="default" />
          </div>
        ) : null}

        {claim.status === "Paid" ? (
          <p className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-emerald-900 text-sm dark:text-emerald-200">
            <Check aria-hidden="true" className="size-4" />
            Paid {formatGBP(net)}
          </p>
        ) : null}

        <div className="flex flex-col gap-2">
          {actions.primary ? (
            <Button onClick={() => onOpen(actions.primary?.id ?? "approve")} className="w-full">
              <Check aria-hidden="true" />
              {actions.primary.label}
            </Button>
          ) : null}
          {actions.canReopen ? <ReopenButton claim={claim} /> : null}
          <div className="flex gap-2">
            {actions.secondary.map((a) => (
              <Button
                key={a.id}
                variant={a.destructive ? "destructive" : "outline"}
                className="flex-1"
                onClick={() => onOpen(a.id)}
              >
                {a.id === "letter" ? <FileText aria-hidden="true" /> : null}
                {a.label}
              </Button>
            ))}
            <MoreMenu items={actions.more} onOpen={onOpen} />
          </div>
        </div>

        {!actions.primary &&
        actions.secondary.length === 0 &&
        actions.more.length === 0 &&
        claim.status !== "Approved" ? (
          <p className="text-muted-foreground text-sm">No actions for your role at this stage.</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** Fixed bottom bar on small screens with the same actions. */
export function MobileActionBar({ claim, request, onOpen }: DecisionProps) {
  const { can } = useRole();
  const actions = claimActions(claim, can);
  const hasAny =
    Boolean(actions.primary) ||
    actions.secondary.length > 0 ||
    actions.more.length > 0 ||
    actions.canReopen ||
    claim.status === "Approved";
  if (!hasAny) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
      {actions.primary ? (
        <Button className="h-10 flex-1" onClick={() => onOpen(actions.primary?.id ?? "approve")}>
          {actions.primary.label}
        </Button>
      ) : null}
      {claim.status === "Approved" ? (
        <div className="flex flex-1 justify-center">
          <PayoutAction claim={claim} request={request} size="default" />
        </div>
      ) : null}
      {actions.canReopen ? (
        <div className="flex-1">
          <ReopenButton claim={claim} />
        </div>
      ) : null}
      {actions.secondary.slice(0, 1).map((a) => (
        <Button key={a.id} variant="outline" className="h-10 flex-1" onClick={() => onOpen(a.id)}>
          {a.label}
        </Button>
      ))}
      <MoreMenu items={[...actions.secondary.slice(1), ...actions.more]} onOpen={onOpen} />
    </div>
  );
}

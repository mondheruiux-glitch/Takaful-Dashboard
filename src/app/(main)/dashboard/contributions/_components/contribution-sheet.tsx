"use client";

import { Check, Flag, MessageSquare, RotateCw, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { dateSortKey, formatDateTime, formatGBP } from "@/lib/format";
import { type ContributionView, retryDirectDebit, sendGraceNotice, sendQuickReply } from "@/lib/takaful/dd-store";
import { reconcileContributionChecked } from "@/lib/takaful/fund-store";
import { cn } from "@/lib/utils";
import { useRole } from "@/stores/role/role-provider";

import { ConfirmDemo } from "../../_components/overview/failed-debits-card";
import { ReconcileDialog } from "../../_components/reconcile-dialog";
import { DemoBadge, StatusBadge } from "../../_components/status-badge";

const QUICK_REPLIES = [
  {
    label: "Payment confirmed",
    text: "Thank you — we've received your contribution and your cover continues as normal.",
  },
  {
    label: "Grace period reminder",
    text: "Your Direct Debit didn't go through. You have 14 days to pay before your cover is affected. Reply if you need help.",
  },
  {
    label: "Retry notice",
    text: "We'll try collecting your contribution again in the next few days. Please make sure funds are available.",
  },
] as const;

function RecoverySteps({ c }: { readonly c: ContributionView }) {
  const failed = c.status === "Failed" || c.status === "Retried" || c.retryCount > 0 || Boolean(c.lastRetry);
  const steps = [
    { label: "Payment failed", done: failed },
    { label: "Participant notified", done: Boolean(c.noticeSent) || c.messages.length > 0 },
    { label: "Retried", done: Boolean(c.lastRetry) || c.status === "Retried" },
    { label: "Paid and reconciled", done: c.status === "Collected" },
  ];
  if (!failed) return null;
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {steps.map((s, i) => (
        <li
          key={s.label}
          className={cn(
            "flex items-center gap-2 rounded-md border px-2 py-1.5 text-xs",
            s.done
              ? "border-transparent bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
              : "text-muted-foreground",
          )}
        >
          {s.done ? <Check aria-hidden="true" className="size-3.5" /> : <span aria-hidden="true">{i + 1}</span>}
          {s.label}
          <span className="sr-only">{s.done ? " (done)" : " (not yet)"}</span>
        </li>
      ))}
    </ol>
  );
}

export function ContributionSheet({
  c,
  open,
  onOpenChange,
  onReport,
}: {
  readonly c: ContributionView;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** Opens the report sheet in place of this one (sheets are never stacked). */
  readonly onReport: () => void;
}) {
  const { actor, can } = useRole();
  const { run } = useAction();
  const canAct = can("reconcile_contributions");
  const followUp = c.status === "Failed" || c.status === "Retried";

  const history = [
    ...(c.lastRetry
      ? [
          {
            at: c.lastRetry.at,
            text: `Retry ${c.lastRetry.count > 1 ? `#${c.lastRetry.count} ` : ""}logged by ${c.lastRetry.byName}`,
          },
        ]
      : []),
    ...(c.noticeSent ? [{ at: c.noticeSent.at, text: `Grace-period notice logged by ${c.noticeSent.byName}` }] : []),
    ...c.messages.map((m) => ({ at: m.at, text: `${m.byName}: “${m.text}”` })),
  ].sort((a, b) => dateSortKey(b.at) - dateSortKey(a.at));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{c.participantName}</SheetTitle>
          <SheetDescription>
            <span className="font-mono tabular-nums">{c.id}</span> · {c.certificateId}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-6">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg bg-muted/60 p-3 text-sm">
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="text-right font-semibold tabular-nums">{formatGBP(c.amount)}</dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd className="justify-self-end">
              <StatusBadge status={c.status} />
            </dd>
            <dt className="text-muted-foreground">Due</dt>
            <dd className="text-right">{c.dueDate}</dd>
            <dt className="text-muted-foreground">Collected</dt>
            <dd className="text-right">{c.collectedDate ?? "—"}</dd>
            <dt className="text-muted-foreground">Method</dt>
            <dd className="text-right">{c.method}</dd>
            <dt className="text-muted-foreground">Retries</dt>
            <dd className="text-right tabular-nums">{c.retryCount}</dd>
          </dl>

          <RecoverySteps c={c} />

          {canAct && followUp ? (
            <section className="flex flex-col gap-2">
              <h3 className="flex items-center gap-2 font-medium text-sm">
                Follow up <DemoBadge />
              </h3>
              <div className="flex flex-wrap gap-2">
                <ConfirmDemo
                  label="Retry"
                  icon={RotateCw}
                  title={`Retry the ${formatGBP(c.amount)} Direct Debit?`}
                  description="Re-presents the collection through BACS. It stays unpaid until the money arrives and is reconciled."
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
                <ReconcileDialog
                  name={c.participantName}
                  amount={c.amount}
                  reference={c.id}
                  failed
                  className="h-10 md:h-7"
                  onReconcile={(confirmedReceived) => reconcileContributionChecked(actor, c.id, { confirmedReceived })}
                />
                <Button size="sm" variant="outline" className="h-10 md:h-7" onClick={onReport}>
                  <Flag aria-hidden="true" />
                  Report
                </Button>
              </div>
            </section>
          ) : null}

          {canAct ? (
            <section className="flex flex-col gap-2">
              <h3 className="flex items-center gap-2 font-medium text-sm">
                <MessageSquare aria-hidden="true" className="size-4" />
                Message the participant <DemoBadge />
              </h3>
              <div className="flex flex-col gap-2">
                {QUICK_REPLIES.map((q) => (
                  <Button
                    key={q.label}
                    variant="outline"
                    className="h-auto justify-start whitespace-normal py-2 text-left"
                    onClick={() =>
                      run(() => sendQuickReply(actor, c.id, q.text), `“${q.label}” logged to ${c.participantName}.`)
                    }
                  >
                    <span className="flex flex-col gap-0.5">
                      <span className="font-medium">{q.label}</span>
                      <span className="font-normal text-muted-foreground text-xs">{q.text}</span>
                    </span>
                  </Button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="flex flex-col gap-2">
            <h3 className="font-medium text-sm">History</h3>
            {history.length === 0 ? (
              <p className="text-muted-foreground text-sm">No follow-up recorded.</p>
            ) : (
              <ol className="flex flex-col gap-2 text-sm">
                {history.map((h) => (
                  <li key={`${h.at}-${h.text}`} className="flex flex-col">
                    <span>{h.text}</span>
                    <span className="text-muted-foreground text-xs">{formatDateTime(h.at)}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

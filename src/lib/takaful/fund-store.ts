/**
 * Treasury ledger and fund actions: reconciliation with permission checks, and the surplus distribution record.
 * Reconciliation keeps the original key and format (takaful_reconciled_tx_ids, string[]).
 */

import { CONTRIBUTIONS, TRANSACTIONS } from "./mock-data";
import { PAYOUT_AUDIT_KEY, PAYOUT_SYNC_EVENT, parseAudit } from "./payout-keys";
import {
  isMatchingTxAndContribution,
  parseReconciledTxIds,
  RECONCILED_TX_STORAGE_KEY,
  SYNC_EVENT_NAME,
  saveReconciledTxIds,
} from "./reconciliation-sync";
import { type Actor, isBulkReconcilable } from "./rules";
import { createSyncedSource, isRecord, parseJSON, readRaw, writeJSON } from "./storage";
import type { Transaction } from "./types";

export interface LedgerEntry extends Transaction {
  /** Recorded by a payout release in this browser, not part of the seeded ledger. */
  readonly fromPayout?: boolean;
}

/** Seeded ledger with reconciliations applied, plus payouts released in this browser. */
export function buildLedger(reconciledIds: readonly string[], audit: ReturnType<typeof parseAudit>): LedgerEntry[] {
  const seeded: LedgerEntry[] = TRANSACTIONS.map((tx) =>
    reconciledIds.includes(tx.id) ? { ...tx, status: "Reconciled", reconciled: true } : tx,
  );
  const known = new Set(seeded.map((t) => t.claimId).filter(Boolean));
  const payouts: LedgerEntry[] = audit
    .filter((a) => !known.has(a.claimId))
    .map((a) => ({
      id: `TXN-${a.reference}`,
      date: new Date(a.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      type: "ClaimPayment",
      claimId: a.claimId,
      amount: a.net,
      direction: "Outflow",
      status: "Completed",
      reference: a.reference,
      reconciled: true,
      fromPayout: true,
    }));
  return [...payouts, ...seeded];
}

export const ledgerSource = createSyncedSource({
  keys: [RECONCILED_TX_STORAGE_KEY, PAYOUT_AUDIT_KEY],
  events: [SYNC_EVENT_NAME, PAYOUT_SYNC_EVENT],
  build: ([reconciled, audit]) => buildLedger(parseReconciledTxIds(reconciled), parseAudit(audit)),
});

type Result<T = undefined> = { ok: true; value: T } | { ok: false; reason: string };

const canReconcile = (actor: Actor) => actor.permissions.includes("reconcile_contributions");

/**
 * Reconcile one transaction. A failed collection needs `confirmedReceived`: someone confirms the money
 * arrived another way (card, bank transfer). Also updates the matching contribution.
 */
export function reconcileOne(
  actor: Actor,
  txId: string,
  opts: { confirmedReceived: boolean },
): Result<string | undefined> {
  if (!canReconcile(actor)) return { ok: false, reason: "Your role can't reconcile transactions." };
  const tx = TRANSACTIONS.find((t) => t.id === txId);
  if (!tx) return { ok: false, reason: "Only seeded ledger entries can be reconciled here." };
  const current = parseReconciledTxIds(readRaw(RECONCILED_TX_STORAGE_KEY));
  if (tx.reconciled || current.includes(txId)) return { ok: false, reason: "Already reconciled." };
  if (tx.status === "Failed" && !opts.confirmedReceived) {
    return { ok: false, reason: "Confirm the money arrived another way before reconciling a failed collection." };
  }
  saveReconciledTxIds([...current, txId]);
  const contribution = CONTRIBUTIONS.find((c) => isMatchingTxAndContribution(tx, c));
  return { ok: true, value: contribution?.id };
}

/** Reconcile every pending entry that isn't a failed collection. Returns how many were reconciled and skipped. */
export function reconcileAllPending(actor: Actor): Result<{ reconciled: number; skippedFailed: number }> {
  if (!canReconcile(actor)) return { ok: false, reason: "Your role can't reconcile transactions." };
  const current = parseReconciledTxIds(readRaw(RECONCILED_TX_STORAGE_KEY));
  const pending = TRANSACTIONS.filter((t) => !current.includes(t.id) && !t.reconciled);
  const eligible = pending.filter(isBulkReconcilable);
  const skippedFailed = pending.filter((t) => t.status === "Failed").length;
  if (eligible.length === 0) {
    return skippedFailed > 0
      ? {
          ok: false,
          reason: `Nothing to reconcile in bulk. ${skippedFailed} failed collection${skippedFailed === 1 ? " needs" : "s need"} an individual check.`,
        }
      : { ok: false, reason: "Everything is already reconciled." };
  }
  saveReconciledTxIds([...current, ...eligible.map((t) => t.id)]);
  return { ok: true, value: { reconciled: eligible.length, skippedFailed } };
}

/** Reconcile from the contribution side (finds the matching ledger entry). */
export function reconcileContributionChecked(
  actor: Actor,
  contributionId: string,
  opts: { confirmedReceived: boolean },
): Result<string | undefined> {
  const contribution = CONTRIBUTIONS.find((c) => c.id === contributionId);
  if (!contribution) return { ok: false, reason: "Contribution not found." };
  const tx = TRANSACTIONS.find((t) => isMatchingTxAndContribution(t, contribution));
  if (!tx) return { ok: false, reason: "No matching ledger entry to reconcile." };
  return reconcileOne(actor, tx.id, opts);
}

/* ─── Surplus distribution ───────────────────────────────────────────────── */

export const SURPLUS_KEY = "takaful_surplus_distribution_v1";
export const SURPLUS_EVENT = "takaful_surplus_sync";

export const SURPLUS_METHODS = [
  {
    value: "cash",
    label: "Cash dividend",
    detail: "BACS payment to each member’s bank account within 14 working days.",
  },
  { value: "discount", label: "Renewal discount", detail: "Credited against next year’s contributions." },
  {
    value: "charity",
    label: "Donate to UK charities",
    detail: "Paid to vetted Shariah-compliant UK charities members elect.",
  },
] as const;

export type SurplusMethod = (typeof SURPLUS_METHODS)[number]["value"];

export interface SurplusDistribution {
  readonly method: SurplusMethod;
  readonly amount: number;
  readonly members: number;
  readonly at: string;
  readonly byName: string;
}

const isDistribution = (v: unknown): v is SurplusDistribution =>
  isRecord(v) && typeof v.method === "string" && typeof v.amount === "number";

const isSurplusOrNull = (v: unknown): v is SurplusDistribution | null => v === null || isDistribution(v);

export function parseSurplus(raw: string | null): SurplusDistribution | null {
  return parseJSON<SurplusDistribution | null>(raw, isSurplusOrNull, null);
}

export const surplusSource = createSyncedSource({
  keys: [SURPLUS_KEY],
  events: [SURPLUS_EVENT],
  build: ([raw]) => parseSurplus(raw ?? null),
});

/** Record a surplus distribution decision (demo: no payments are made). */
export function distributeSurplus(
  actor: Actor,
  input: { method: SurplusMethod; amount: number; members: number },
): Result {
  if (!actor.permissions.includes("release_claim_payment"))
    return { ok: false, reason: "Your role can't distribute surplus." };
  const existing = parseSurplus(readRaw(SURPLUS_KEY));
  if (existing !== null) return { ok: false, reason: `Already distributed by ${existing.byName}.` };
  writeJSON(SURPLUS_KEY, { ...input, at: new Date().toISOString(), byName: actor.name } satisfies SurplusDistribution, {
    name: SURPLUS_EVENT,
  });
  return { ok: true, value: undefined };
}

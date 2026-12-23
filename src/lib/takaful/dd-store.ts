/**
 * Direct Debit follow-up actions (retry, grace-period notice). Simulated: nothing is sent to a bank.
 * A retry never marks a contribution collected; only a confirmed reconciliation does that.
 */

import { CONTRIBUTIONS, TRANSACTIONS } from "./mock-data";
import {
  isMatchingTxAndContribution,
  parseReconciledTxIds,
  RECONCILED_TX_STORAGE_KEY,
  SYNC_EVENT_NAME,
} from "./reconciliation-sync";
import type { Actor } from "./rules";
import { createSyncedSource, isRecord, parseJSON, readRaw, writeJSON } from "./storage";
import type { Contribution } from "./types";

export const DD_ACTIONS_KEY = "takaful_dd_actions_v1";
export const DD_ACTIONS_EVENT = "takaful_dd_actions_sync";

interface ActionStamp {
  readonly at: string;
  readonly byId: string;
  readonly byName: string;
}

export interface DdActions {
  readonly retries: Record<string, ActionStamp & { readonly count: number }>;
  readonly notices: Record<string, ActionStamp>;
  /** Quick replies logged to participants (demo; nothing is sent). Added later; may be missing. */
  readonly messages?: Record<string, (ActionStamp & { readonly text: string })[]>;
}

const EMPTY: DdActions = { retries: {}, notices: {} };

const isDdActions = (value: unknown): value is DdActions =>
  isRecord(value) && isRecord(value.retries) && isRecord(value.notices);

export const parseDdActions = (raw: string | null) => parseJSON(raw, isDdActions, EMPTY);

export interface ContributionView extends Contribution {
  readonly lastRetry?: ActionStamp & { readonly count: number };
  readonly noticeSent?: ActionStamp;
  readonly messages: (ActionStamp & { readonly text: string })[];
  readonly reconciled: boolean;
}

export function buildContributions(reconciledIds: readonly string[], actions: DdActions): ContributionView[] {
  return CONTRIBUTIONS.map((c) => {
    const reconciled = TRANSACTIONS.some((tx) => reconciledIds.includes(tx.id) && isMatchingTxAndContribution(tx, c));
    const retry = actions.retries[c.id];
    let status = c.status;
    if (reconciled) status = "Collected";
    else if (retry && c.status === "Failed") status = "Retried";
    return {
      ...c,
      status,
      retryCount: c.retryCount + (retry?.count ?? 0),
      collectedDate: reconciled ? (c.collectedDate ?? c.dueDate) : c.collectedDate,
      lastRetry: retry,
      noticeSent: actions.notices[c.id],
      messages: actions.messages?.[c.id] ?? [],
      reconciled,
    };
  });
}

export const contributionsSource = createSyncedSource({
  keys: [RECONCILED_TX_STORAGE_KEY, DD_ACTIONS_KEY],
  events: [SYNC_EVENT_NAME, DD_ACTIONS_EVENT],
  build: ([reconciled, actions]) => buildContributions(parseReconciledTxIds(reconciled), parseDdActions(actions)),
});

const stamp = (actor: Actor): ActionStamp => ({ at: new Date().toISOString(), byId: actor.id, byName: actor.name });

function guard(actor: Actor, contributionId: string) {
  if (!actor.permissions.includes("reconcile_contributions")) return "Your role can't action Direct Debits.";
  const c = CONTRIBUTIONS.find((x) => x.id === contributionId);
  if (!c) return "Contribution not found.";
  if (c.status !== "Failed" && c.status !== "Retried") return "Only failed collections can be followed up.";
  return null;
}

/** Log a BACS re-presentation (demo). Throws StorageWriteError if the save fails. */
export function retryDirectDebit(actor: Actor, contributionId: string) {
  const reason = guard(actor, contributionId);
  if (reason) return { ok: false, reason } as const;
  const actions = parseDdActions(readRaw(DD_ACTIONS_KEY));
  const previous = actions.retries[contributionId];
  writeJSON(
    DD_ACTIONS_KEY,
    {
      ...actions,
      retries: { ...actions.retries, [contributionId]: { ...stamp(actor), count: (previous?.count ?? 0) + 1 } },
    },
    { name: DD_ACTIONS_EVENT },
  );
  return { ok: true } as const;
}

/** Log a 14-day grace-period notice (demo). */
export function sendGraceNotice(actor: Actor, contributionId: string) {
  const reason = guard(actor, contributionId);
  if (reason) return { ok: false, reason } as const;
  const actions = parseDdActions(readRaw(DD_ACTIONS_KEY));
  writeJSON(
    DD_ACTIONS_KEY,
    { ...actions, notices: { ...actions.notices, [contributionId]: stamp(actor) } },
    { name: DD_ACTIONS_EVENT },
  );
  return { ok: true } as const;
}

/** Log a templated message to the participant (demo: nothing is sent). */
export function sendQuickReply(actor: Actor, contributionId: string, text: string) {
  if (!actor.permissions.includes("reconcile_contributions")) {
    return { ok: false, reason: "Your role can't message about contributions." } as const;
  }
  if (!text.trim()) return { ok: false, reason: "Choose a message." } as const;
  if (!CONTRIBUTIONS.some((c) => c.id === contributionId))
    return { ok: false, reason: "Contribution not found." } as const;
  const actions = parseDdActions(readRaw(DD_ACTIONS_KEY));
  const previous = actions.messages?.[contributionId] ?? [];
  writeJSON(
    DD_ACTIONS_KEY,
    {
      ...actions,
      messages: { ...actions.messages, [contributionId]: [...previous, { ...stamp(actor), text: text.trim() }] },
    },
    { name: DD_ACTIONS_EVENT },
  );
  return { ok: true } as const;
}

/**
 * Payout release and dual sign-off.
 * - £10,000 or less: one person with release permission, after confirmation.
 * - Over £10,000: Finance requests, then a different person with co-sign permission signs with a PIN.
 * The PIN is checked for format only and never stored.
 */

import { buildClaims, CLAIM_UPDATES_KEY, type ClaimView, parseClaimUpdates } from "./claim-store";
import { parseStoredReports, REPORTS_STORAGE_KEY } from "./management-reports";
import { buildParticipants, PARTICIPANT_ACTIONS_KEY, parseParticipantActions } from "./participant-store";
import {
  PAYOUT_AUDIT_KEY,
  PAYOUT_REQUESTS_KEY,
  PAYOUT_SYNC_EVENT,
  parseAudit,
  parseReleasedIds,
  parseRequests,
  RELEASED_CLAIMS_KEY,
} from "./payout-keys";
import {
  type Actor,
  bacsReference,
  canCoSign,
  canRelease,
  canRequestCoSign,
  netPayable,
  type PayoutAuditEntry,
  type PayoutRequest,
  requiresCoSign,
} from "./rules";
import { createSyncedSource, readRaw, writeJSON } from "./storage";

export interface PayoutState {
  readonly releasedIds: string[];
  readonly requests: PayoutRequest[];
  readonly audit: PayoutAuditEntry[];
  /** Approved, unreleased claims with something to pay, highest first. */
  readonly queue: PayoutQueueItem[];
}

export interface PayoutQueueItem {
  readonly claim: ClaimView;
  readonly net: number;
  readonly dual: boolean;
  readonly request?: PayoutRequest;
}

function buildPayoutState(raws: (string | null)[]): PayoutState {
  const [updatesRaw, releasedRaw, requestsRaw, auditRaw] = raws;
  const releasedIds = parseReleasedIds(releasedRaw ?? null);
  const requests = parseRequests(requestsRaw ?? null);
  const audit = parseAudit(auditRaw ?? null);
  const claims = buildClaims(parseClaimUpdates(updatesRaw ?? null), releasedIds, audit);
  const queue = claims
    .filter((c) => c.status === "Approved" && !c.released && netPayable(c) > 0)
    .map((claim) => {
      const net = netPayable(claim);
      return { claim, net, dual: requiresCoSign(net), request: requests.find((r) => r.claimId === claim.id) };
    })
    .sort((a, b) => b.net - a.net);
  return { releasedIds, requests, audit, queue };
}

const PAYOUT_KEYS = [CLAIM_UPDATES_KEY, RELEASED_CLAIMS_KEY, PAYOUT_REQUESTS_KEY, PAYOUT_AUDIT_KEY] as const;

export const payoutSource = createSyncedSource({
  keys: PAYOUT_KEYS,
  events: [PAYOUT_SYNC_EVENT, "takaful_claim_updates_sync"],
  build: buildPayoutState,
});

const readState = () => buildPayoutState(PAYOUT_KEYS.map(readRaw));

/** Current account standing for a claim's participant, read from saved data. */
function standingFor(participantId: string) {
  const participants = buildParticipants(
    parseParticipantActions(readRaw(PARTICIPANT_ACTIONS_KEY)),
    parseStoredReports(readRaw(REPORTS_STORAGE_KEY)),
  );
  return participants.find((p) => p.id === participantId)?.accountStatus;
}

export type PayoutResult = { ok: true; reference?: string } | { ok: false; reason: string };

function findClaim(state: PayoutState, claimId: string) {
  // Includes released claims so the rules can say "already released".
  const raws = [readRaw(CLAIM_UPDATES_KEY)];
  return buildClaims(parseClaimUpdates(raws[0] ?? null), state.releasedIds, state.audit).find((c) => c.id === claimId);
}

function commitRelease(state: PayoutState, entry: PayoutAuditEntry) {
  const previousAudit = readRaw(PAYOUT_AUDIT_KEY);
  writeJSON(PAYOUT_AUDIT_KEY, [entry, ...state.audit]);
  try {
    // The released list is the source of truth for "paid"; write it last.
    writeJSON(RELEASED_CLAIMS_KEY, [...state.releasedIds, entry.claimId], { name: PAYOUT_SYNC_EVENT });
  } catch (error) {
    // Best effort: don't leave an audit entry for a release that didn't save.
    try {
      writeJSON(PAYOUT_AUDIT_KEY, previousAudit ? JSON.parse(previousAudit) : []);
    } catch {
      // Nothing more we can do; the error below tells the user to retry.
    }
    throw error;
  }
  const remaining = state.requests.filter((r) => r.claimId !== entry.claimId);
  if (remaining.length !== state.requests.length) {
    writeJSON(PAYOUT_REQUESTS_KEY, remaining, { name: PAYOUT_SYNC_EVENT });
  }
}

/** Release a payout of £10,000 or less. Throws StorageWriteError if the save fails. */
export function releasePayout(actor: Actor, claimId: string): PayoutResult {
  const state = readState();
  const claim = findClaim(state, claimId);
  if (!claim) return { ok: false, reason: "Claim not found." };
  const rule = canRelease(actor, {
    claim,
    releasedIds: state.releasedIds,
    accountStanding: standingFor(claim.participantId),
  });
  if (!rule.ok) return rule;

  const reference = bacsReference(claim.id, false);
  commitRelease(state, {
    claimId: claim.id,
    reference,
    net: netPayable(claim),
    kind: "single",
    releasedById: actor.id,
    releasedByName: actor.name,
    at: new Date().toISOString(),
  });
  return { ok: true, reference };
}

/** Request a co-signature for a payout over £10,000. */
export function requestCoSign(actor: Actor, claimId: string): PayoutResult {
  const state = readState();
  const claim = findClaim(state, claimId);
  if (!claim) return { ok: false, reason: "Claim not found." };
  const existingRequest = state.requests.find((r) => r.claimId === claimId);
  const rule = canRequestCoSign(actor, {
    claim,
    releasedIds: state.releasedIds,
    existingRequest,
    accountStanding: standingFor(claim.participantId),
  });
  if (!rule.ok) return rule;

  writeJSON(
    PAYOUT_REQUESTS_KEY,
    [
      ...state.requests,
      {
        claimId,
        requestedById: actor.id,
        requestedByName: actor.name,
        requestedAt: new Date().toISOString(),
        net: netPayable(claim),
      },
    ],
    { name: PAYOUT_SYNC_EVENT },
  );
  return { ok: true };
}

/** Second signature. The PIN is validated and discarded. */
export function coSignPayout(actor: Actor, claimId: string, pin: string): PayoutResult {
  const state = readState();
  const claim = findClaim(state, claimId);
  if (!claim) return { ok: false, reason: "Claim not found." };
  const request = state.requests.find((r) => r.claimId === claimId);
  const rule = canCoSign(actor, {
    claim,
    releasedIds: state.releasedIds,
    request,
    pin,
    accountStanding: standingFor(claim.participantId),
  });
  if (!rule.ok || !request) return rule.ok ? { ok: false, reason: "No request found." } : rule;

  const reference = bacsReference(claim.id, true);
  commitRelease(state, {
    claimId: claim.id,
    reference,
    net: netPayable(claim),
    kind: "dual",
    releasedById: request.requestedById,
    releasedByName: request.requestedByName,
    coSignedById: actor.id,
    coSignedByName: actor.name,
    at: new Date().toISOString(),
  });
  return { ok: true, reference };
}

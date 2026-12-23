import type { PayoutAuditEntry, PayoutRequest } from "./rules";
import { isArray, isRecord, isStringArray, parseJSON } from "./storage";

/** Shared with the original app: claim IDs whose payout has been released. Format: string[]. */
export const RELEASED_CLAIMS_KEY = "takaful_released_claim_ids";
export const PAYOUT_REQUESTS_KEY = "takaful_payout_requests_v1";
export const PAYOUT_AUDIT_KEY = "takaful_payout_audit_v1";
export const PAYOUT_SYNC_EVENT = "takaful_payout_sync";

/**
 * Seed: Amira (Finance) has requested CLM-2024-0883 (£13,900), so a co-signature can be demonstrated.
 * Used only while no requests have been saved.
 */
export const SEED_PAYOUT_REQUESTS: PayoutRequest[] = [
  {
    claimId: "CLM-2024-0883",
    requestedById: "U-FIN-001",
    requestedByName: "Amira Siddiqui",
    requestedAt: "2026-07-20T09:30:00.000Z",
    net: 13_900,
  },
];

const isRequestList = (value: unknown): value is PayoutRequest[] =>
  isArray(value) && value.every((r) => isRecord(r) && typeof r.claimId === "string");

const isAuditList = (value: unknown): value is PayoutAuditEntry[] =>
  isArray(value) && value.every((r) => isRecord(r) && typeof r.claimId === "string");

export const parseReleasedIds = (raw: string | null) => parseJSON(raw, isStringArray, []);
export const parseRequests = (raw: string | null) => parseJSON(raw, isRequestList, SEED_PAYOUT_REQUESTS);
export const parseAudit = (raw: string | null) => parseJSON(raw, isAuditList, []);

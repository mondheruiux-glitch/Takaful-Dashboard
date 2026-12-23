/**
 * Takaful workflow rules: money, payouts and claim ownership.
 *
 * Pure functions with type-only imports, so they run unchanged under `node --test`.
 * Every release path in the UI must go through these checks; the stores re-run them against saved data.
 *
 * This is a browser-only demo. These checks are not security: real payouts need server-side
 * authentication, permissions, transactions and an audit log.
 */

import type { Permission } from "./permissions";
import type { Certificate, Claim, ClaimStatus, ClaimType, Transaction, UserRole } from "./types";

/** Payouts strictly above this need a second signature from a different person. */
export const HIGH_VALUE_THRESHOLD = 10_000;
/** A claim is over SLA when it has been open longer than this while the handler still owns it. */
export const CLAIM_SLA_DAYS = 10;
/** Handler average handling-time target. */
export const HANDLING_TARGET_DAYS = 7;

export interface Actor {
  readonly id: string;
  readonly name: string;
  readonly role: UserRole;
  readonly permissions: readonly Permission[];
}

export type RuleResult = { readonly ok: true } | { readonly ok: false; readonly reason: string };

const ok: RuleResult = { ok: true };
const fail = (reason: string): RuleResult => ({ ok: false, reason });

const can = (actor: Actor, permission: Permission) => actor.permissions.includes(permission);

/* ─── Excess and settlement ──────────────────────────────────────────────── */

/** Standard excess for a certificate: compulsory + voluntary. */
export function standardExcess(cert: Pick<Certificate, "compulsoryExcess" | "voluntaryExcess">): number {
  return Math.max(0, cert.compulsoryExcess) + Math.max(0, cert.voluntaryExcess);
}

/**
 * The certificate's damage-specific excess for this claim type, if it lists one.
 * Shown as a notice only: whether it replaces or adds to the standard excess is unconfirmed.
 */
export function perilExcessNotice(
  cert: Pick<Certificate, "escapeOfWaterExcess" | "floodExcess" | "subsidenceExcess">,
  type: ClaimType,
): number | undefined {
  if (type === "Escape of Water" || type === "Water Leak") return cert.escapeOfWaterExcess;
  if (type === "Flood") return cert.floodExcess;
  if (type === "Subsidence") return cert.subsidenceExcess;
  return undefined;
}

export interface Settlement {
  readonly gross: number;
  readonly excess: number;
  readonly net: number;
}

/** Net = max(0, gross − (compulsory + voluntary excess)), rounded to pence. */
export function computeSettlement(
  gross: number,
  cert: Pick<Certificate, "compulsoryExcess" | "voluntaryExcess">,
): Settlement {
  const safeGross = Number.isFinite(gross) ? Math.max(0, gross) : 0;
  const excess = standardExcess(cert);
  const net = Math.round(Math.max(0, safeGross - excess) * 100) / 100;
  return { gross: safeGross, excess, net };
}

/** The amount Finance would pay. Never falls back to the amount claimed. */
export function netPayable(claim: Pick<Claim, "netSettlementAmount" | "amountApproved">): number {
  return claim.netSettlementAmount ?? claim.amountApproved ?? 0;
}

export function requiresCoSign(net: number): boolean {
  return net > HIGH_VALUE_THRESHOLD;
}

/** BACS-TK-2026-0891 or BACS-TK-2026-DUAL-0883 */
export function bacsReference(claimId: string, dual: boolean): string {
  const suffix = claimId.split("-").pop() ?? claimId;
  return dual ? `BACS-TK-2026-DUAL-${suffix}` : `BACS-TK-2026-${suffix}`;
}

/** Executive clearance PIN: 4–6 digits. Checked for format only and never stored. */
export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

/* ─── Claim decisions ────────────────────────────────────────────────────── */

const HANDLER_STATUSES: readonly ClaimStatus[] = ["Submitted", "Under Review", "Awaiting Information"];

/** True while the claim is still with the handler (not approved, paid or rejected). */
export function isWithHandler(status: ClaimStatus): boolean {
  return HANDLER_STATUSES.includes(status);
}

export function isOverSla(claim: Pick<Claim, "status" | "daysOpen">): boolean {
  return isWithHandler(claim.status) && claim.daysOpen > CLAIM_SLA_DAYS;
}

export function canApproveClaim(
  actor: Actor,
  claim: Pick<Claim, "status">,
  cert: Pick<Certificate, "compulsoryExcess" | "voluntaryExcess"> | undefined,
): RuleResult {
  if (!can(actor, "approve_claim")) return fail("Your role can't approve claims.");
  if (!isWithHandler(claim.status)) return fail(`A claim that is ${claim.status.toLowerCase()} can't be approved.`);
  if (!cert) return fail("No certificate is linked to this claim, so the excess can't be calculated.");
  return ok;
}

/** Who acts next on a claim, for queue rows. */
export function nextActor(claim: Pick<Claim, "status" | "netSettlementAmount" | "amountApproved">): string {
  switch (claim.status) {
    case "Submitted":
    case "Under Review":
      return "Claims handler";
    case "Awaiting Information":
      return "Participant";
    case "Approved":
      return requiresCoSign(netPayable(claim)) ? "Finance + co-signer" : "Finance";
    default:
      return "No one";
  }
}

/* ─── Payouts ────────────────────────────────────────────────────────────── */

export interface PayoutRequest {
  readonly claimId: string;
  readonly requestedById: string;
  readonly requestedByName: string;
  readonly requestedAt: string;
  readonly net: number;
}

export interface PayoutAuditEntry {
  readonly claimId: string;
  readonly reference: string;
  readonly net: number;
  readonly kind: "single" | "dual";
  /** Finance officer who released or requested. */
  readonly releasedById: string;
  readonly releasedByName: string;
  /** Second signer for dual payouts. */
  readonly coSignedById?: string;
  readonly coSignedByName?: string;
  readonly at: string;
}

/** Account standings that stop claim payouts until lifted. */
export const PAYOUT_BLOCKING_STANDINGS = ["Frozen", "Suspended", "Banned"] as const;

export function accountBlocksPayout(standing: string | undefined): boolean {
  return (PAYOUT_BLOCKING_STANDINGS as readonly string[]).includes(standing ?? "");
}

interface PayoutContext {
  readonly claim: Pick<Claim, "id" | "status" | "netSettlementAmount" | "amountApproved">;
  /** IDs in takaful_released_claim_ids. */
  readonly releasedIds: readonly string[];
  /** The participant's current account standing. Frozen, suspended and banned accounts can't be paid. */
  readonly accountStanding?: string;
}

function payableClaim({ claim, releasedIds, accountStanding }: PayoutContext): RuleResult {
  if (releasedIds.includes(claim.id) || claim.status === "Paid") return fail("This payout has already been released.");
  if (accountBlocksPayout(accountStanding)) {
    return fail(`Payouts are blocked: the participant’s account is ${accountStanding?.toLowerCase()}.`);
  }
  if (claim.status !== "Approved") return fail(`Only approved claims can be paid. This claim is ${claim.status}.`);
  if (netPayable(claim) <= 0) return fail("There is no net amount to pay.");
  return ok;
}

/** Single-signature release: £10,000.00 or less. */
export function canRelease(actor: Actor, ctx: PayoutContext): RuleResult {
  if (!can(actor, "release_claim_payment")) return fail("Your role can't release payouts.");
  const payable = payableClaim(ctx);
  if (!payable.ok) return payable;
  if (requiresCoSign(netPayable(ctx.claim))) return fail("Payouts over £10,000 need a co-signature.");
  return ok;
}

/** First step of a dual payout: over £10,000. */
export function canRequestCoSign(
  actor: Actor,
  ctx: PayoutContext & { readonly existingRequest?: PayoutRequest },
): RuleResult {
  if (!can(actor, "release_claim_payment")) return fail("Your role can't request payouts.");
  const payable = payableClaim(ctx);
  if (!payable.ok) return payable;
  if (!requiresCoSign(netPayable(ctx.claim))) return fail("Payouts of £10,000 or less don't need a co-signature.");
  if (ctx.existingRequest) return fail(`${ctx.existingRequest.requestedByName} has already requested this payout.`);
  return ok;
}

/** Second signature: a different person with co-sign permission and a valid PIN. */
export function canCoSign(
  actor: Actor,
  ctx: PayoutContext & { readonly request?: PayoutRequest; readonly pin: string },
): RuleResult {
  if (!can(actor, "cosign_claim_payment")) return fail("Your role can't co-sign payouts.");
  const payable = payableClaim(ctx);
  if (!payable.ok) return payable;
  if (!requiresCoSign(netPayable(ctx.claim))) return fail("This payout doesn't need a co-signature.");
  if (!ctx.request) return fail("Finance hasn't requested this payout yet.");
  if (ctx.request.requestedById === actor.id)
    return fail("You requested this payout, so someone else must co-sign it.");
  if (!isValidPin(ctx.pin)) return fail("Enter a 4–6 digit PIN.");
  return ok;
}

/* ─── Reconciliation ─────────────────────────────────────────────────────── */

/** A failed collection can't be bulk-reconciled: the money never arrived. It needs an individual, confirmed reconcile. */
export function isBulkReconcilable(tx: Pick<Transaction, "status" | "reconciled">): boolean {
  return !tx.reconciled && tx.status !== "Failed" && tx.status !== "Reconciled";
}

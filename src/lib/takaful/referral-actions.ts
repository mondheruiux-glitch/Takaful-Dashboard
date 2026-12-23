/**
 * Management decisions on compliance referrals, with permission checks.
 * Writes go through management-reports so the takaful_management_reports_v3 format is unchanged.
 */

import type { MutationResult } from "./claim-store";
import {
  addDisciplinaryReport,
  applyManagementFinalAction,
  applyManagementPreAction,
  type DisciplinaryReport,
  getStoredReports,
} from "./management-reports";
import type { Actor } from "./rules";
import type { Contribution } from "./types";

export const INTERIM_ACTIONS = [
  { value: "Formal Warning Notice", effect: "Sets the account to Warning issued." },
  { value: "Freeze Claims Payouts", effect: "Freezes the account: no claim payouts until lifted." },
  { value: "Pause Direct Debit", effect: "Marks the account under investigation and pauses collection." },
  { value: "Forensic Audit", effect: "Marks the account under investigation for an audit." },
] as const;

export const FINAL_ACTIONS = [
  { value: "Suspend Account", effect: "Suspends membership. Cover stops until reinstated." },
  { value: "Permanent Ban", effect: "Bans the participant permanently." },
  { value: "Dismiss Referral", effect: "Closes the referral with no action on the account." },
] as const;

export type FinalAction = (typeof FINAL_ACTIONS)[number]["value"];

export const FINANCE_REPORT_CATEGORIES = [
  "Direct Debit Mandate Default / Repeated BACS Failure",
  "Suspicious Unreconciled Deposit / Anti-Money Laundering (AML)",
  "Contribution Arrears Beyond Grace Period",
  "Other Financial Irregularity",
] as const;

export const CLAIM_REFERRAL_CATEGORIES = [
  "Excessive / Repeat Claims",
  "Suspected Fraud / Arnaque",
  "Document Falsification",
  "Inconsistent Loss Event",
  "Non-Disclosure at Inception",
  "Aggressive / Uncooperative Conduct",
  "Other Irregularity",
] as const;

const refuse = (reason: string): MutationResult<never> => ({ ok: false, reason });

function decidable(actor: Actor, reportId: string): DisciplinaryReport | string {
  if (!actor.permissions.includes("manage_participant_account")) return "Your role can't decide referrals.";
  const report = getStoredReports().find((r) => r.id === reportId);
  if (!report) return "Referral not found.";
  if (["Suspended", "Banned", "Dismissed"].includes(report.status)) return "This referral is already closed.";
  return report;
}

export function takeInterimAction(actor: Actor, reportId: string, action: string, notes: string): MutationResult {
  const report = decidable(actor, reportId);
  if (typeof report === "string") return refuse(report);
  if (!INTERIM_ACTIONS.some((a) => a.value === action)) return refuse("Choose an interim action.");
  applyManagementPreAction(reportId, action, notes.trim(), actor.name);
  return { ok: true, value: undefined };
}

export function takeFinalAction(actor: Actor, reportId: string, action: FinalAction, reason: string): MutationResult {
  const report = decidable(actor, reportId);
  if (typeof report === "string") return refuse(report);
  if (!reason.trim()) return refuse("Give a reason for this decision.");
  applyManagementFinalAction(reportId, action, reason.trim(), actor.name);
  return { ok: true, value: undefined };
}

/** Finance reports a Direct Debit or payment irregularity to Management. */
export function fileFinanceReport(
  actor: Actor,
  contribution: Pick<Contribution, "participantId" | "participantName" | "certificateId" | "amount">,
  input: { category: string; notes: string; auditReference: string },
): MutationResult<string> {
  if (!actor.permissions.includes("reconcile_contributions")) return refuse("Your role can't file finance reports.");
  if (!input.notes.trim()) return refuse("Describe the issue.");
  const report = addDisciplinaryReport({
    participantId: contribution.participantId,
    participantName: contribution.participantName,
    source: "finance",
    reporterName: actor.name,
    reporterRole: "Finance",
    category: input.category,
    notes: input.notes.trim(),
    auditReference: input.auditReference.trim() || `BACS-${contribution.certificateId}`,
    amount: contribution.amount,
  });
  return { ok: true, value: report.id };
}

/** Refer a participant to Management without a specific claim (from the participant file). */
export function referParticipantDirect(
  actor: Actor,
  participant: { readonly id: string; readonly name: string },
  input: { category: string; summary: string },
): MutationResult<string> {
  if (!actor.permissions.includes("flag_participant")) return refuse("Your role can't refer participants.");
  if (!input.summary.trim()) return refuse("Describe the concern.");
  const report = addDisciplinaryReport({
    participantId: participant.id,
    participantName: participant.name,
    source: "claim_handler",
    reporterName: actor.name,
    reporterRole: actor.role === "claim_handler" ? "Claims" : "Management",
    category: input.category,
    notes: input.summary.trim(),
  });
  return { ok: true, value: report.id };
}

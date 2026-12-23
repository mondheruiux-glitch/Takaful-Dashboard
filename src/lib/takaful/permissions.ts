import type { UserRole } from "./types";

/* ─── Permission Definitions ─────────────────────────────────────────────── */
export type Permission =
  | "view_own_certificate"
  | "view_all_certificates"
  | "create_claim"
  | "view_own_claims"
  | "view_all_claims"
  | "manage_claim"
  | "approve_claim"
  | "escalate_claim"
  | "view_internal_notes"
  | "create_internal_notes"
  | "send_participant_message"
  | "view_own_contributions"
  | "view_all_contributions"
  | "reconcile_contributions"
  | "release_claim_payment"
  /** Second signature on payouts over £10,000. Must be a different person from the requester. */
  | "cosign_claim_payment"
  /** Change a claim's handler or priority. */
  | "reassign_claim"
  /** Approve a discretionary goodwill payment outside the policy terms. */
  | "authorize_ex_gratia"
  | "view_pool_simplified"
  | "view_pool_full"
  | "view_transactions"
  | "view_financial_reports"
  | "view_management_analytics"
  | "view_risk_analytics"
  | "manage_users"
  | "add_participant"
  | "flag_participant"
  | "manage_participant_account"
  | "view_participant_reports"
  | "manage_staff"
  | "view_team_performance"
  | "view_audit_logs"
  | "system_override";

/* ─── Role → Permission Map (single source of truth) ─────────────────────── */
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  participant: [
    "view_own_certificate",
    "create_claim",
    "view_own_claims",
    "view_own_contributions",
    "view_pool_simplified",
    "send_participant_message",
  ],
  claim_handler: [
    "view_all_certificates",
    "view_own_claims",
    "view_all_claims",
    "manage_claim",
    "approve_claim",
    "escalate_claim",
    "view_internal_notes",
    "create_internal_notes",
    "send_participant_message",
    "flag_participant",
    "view_participant_reports",
  ],
  finance: [
    "view_all_certificates",
    "view_all_claims",
    "view_all_contributions",
    "reconcile_contributions",
    "release_claim_payment",
    "view_pool_full",
    "view_transactions",
    "view_financial_reports",
  ],
  management: [
    "cosign_claim_payment",
    "reassign_claim",
    "authorize_ex_gratia",
    "view_all_certificates",
    "view_all_claims",
    "view_all_contributions",
    "view_pool_full",
    "view_transactions",
    "view_financial_reports",
    "view_management_analytics",
    "view_risk_analytics",
    "view_internal_notes",
    "manage_users",
    "add_participant",
    "flag_participant",
    "manage_participant_account",
    "view_participant_reports",
    "view_team_performance",
  ],
  super_admin: [
    "view_own_certificate",
    "view_all_certificates",
    "create_claim",
    "view_own_claims",
    "view_all_claims",
    "manage_claim",
    "approve_claim",
    "escalate_claim",
    "view_internal_notes",
    "create_internal_notes",
    "send_participant_message",
    "view_own_contributions",
    "view_all_contributions",
    "reconcile_contributions",
    "release_claim_payment",
    "cosign_claim_payment",
    "reassign_claim",
    "authorize_ex_gratia",
    "view_pool_simplified",
    "view_pool_full",
    "view_transactions",
    "view_financial_reports",
    "view_management_analytics",
    "view_risk_analytics",
    "manage_users",
    "add_participant",
    "flag_participant",
    "manage_participant_account",
    "view_participant_reports",
    "manage_staff",
    "view_team_performance",
    "view_audit_logs",
    "system_override",
  ],
};

/* ─── Permission Check Utilities ─────────────────────────────────────────── */

/** Pure function — check if a role has a specific permission */
export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

// The React hook (usePermission) lives in src/stores/role so this module stays framework-free.

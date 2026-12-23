import { CERTIFICATES, CLAIM_DOCUMENTS, CLAIMS, PARTICIPANT_ACTIVITY, PARTICIPANTS } from "./mock-data";
import { getSynchronizedContributions, getSynchronizedTransactions } from "./reconciliation-sync";
import type {
  Certificate,
  Claim,
  ClaimDocument,
  Contribution,
  Participant,
  ParticipantActivity,
  Transaction,
} from "./types";

export interface ParticipantSummary {
  participant: Participant;
  certificate?: Certificate;
  contributions: Contribution[];
  claims: Claim[];
  documents: ClaimDocument[];
  transactions: Transaction[];
  activities: ParticipantActivity[];
  financialStats: {
    totalContributions: number;
    outstandingAmount: number;
    lastPaymentDate: string;
    lastPaymentMethod: string;
    paymentHealth: "Healthy" | "Action Required" | "Overdue";
  };
  claimsStats: {
    totalClaims: number;
    totalPaid: number;
    openClaimsCount: number;
  };
}

/**
 * Find participant by ID or name
 */
export function getParticipantById(id: string): Participant | undefined {
  const norm = id.toLowerCase().trim();
  return PARTICIPANTS.find((p) => p.id.toLowerCase() === norm || p.name.toLowerCase() === norm);
}

/**
 * Get comprehensive participant aggregated record
 */
export function getParticipantProfile(id: string): ParticipantSummary | null {
  const participant = getParticipantById(id);
  if (!participant) return null;

  // Synced contributions & transactions
  const allContributions = getSynchronizedContributions();
  const allTransactions = getSynchronizedTransactions();

  // Find primary certificate
  const certificate = CERTIFICATES.find(
    (c) =>
      c.participantId === participant.id ||
      c.id === `TK-2024-${participant.id.replace("P-", "")}` ||
      (participant.id === "P-0098" && c.id === "TK-2024-0098"),
  );

  // Contributions for this participant
  const contributions = allContributions.filter(
    (c) => c.participantId === participant.id || c.participantName.toLowerCase() === participant.name.toLowerCase(),
  );

  // Claims for this participant
  const claims = CLAIMS.filter(
    (c) => c.participantId === participant.id || c.participantName.toLowerCase() === participant.name.toLowerCase(),
  );

  // Claim IDs
  const claimIds = new Set(claims.map((c) => c.id));

  // Documents attached to participant claims
  const documents = CLAIM_DOCUMENTS.filter(
    (doc) => claimIds.has(doc.claimId) || doc.uploadedBy.toLowerCase() === participant.name.toLowerCase(),
  );

  // Transactions for this participant
  const transactions = allTransactions.filter(
    (t) =>
      t.participantId === participant.id ||
      (t.participantName && t.participantName.toLowerCase() === participant.name.toLowerCase()),
  );

  // Activities
  const activities = PARTICIPANT_ACTIVITY.filter((act) => act.participantId === participant.id).sort((a, b) =>
    b.id.localeCompare(a.id),
  );

  // Compute financial stats
  let totalContributions = 0;
  let outstandingAmount = 0;
  let lastPaymentDate = "—";
  let lastPaymentMethod = "Direct Debit";

  contributions.forEach((c) => {
    if (c.status === "Collected") {
      totalContributions += c.amount;
      lastPaymentDate = c.collectedDate || c.dueDate;
      lastPaymentMethod = c.method;
    } else if (c.status === "Failed" || c.status === "Retried") {
      outstandingAmount += c.amount;
    }
  });

  const paymentHealth: "Healthy" | "Action Required" | "Overdue" =
    outstandingAmount > 0 ? "Action Required" : "Healthy";

  // Compute claims stats
  let totalPaid = 0;
  let openClaimsCount = 0;

  claims.forEach((c) => {
    if (c.status === "Paid" && c.amountApproved) {
      totalPaid += c.amountApproved;
    }
    if (
      c.status === "Submitted" ||
      c.status === "Under Review" ||
      c.status === "Awaiting Information" ||
      c.status === "Approved"
    ) {
      openClaimsCount++;
    }
  });

  return {
    participant,
    certificate,
    contributions,
    claims,
    documents,
    transactions,
    activities,
    financialStats: {
      totalContributions,
      outstandingAmount,
      lastPaymentDate,
      lastPaymentMethod,
      paymentHealth,
    },
    claimsStats: {
      totalClaims: claims.length > 0 ? claims.length : (participant.totalClaims ?? 0),
      totalPaid: totalPaid > 0 ? totalPaid : (participant.totalClaimValue ?? 0),
      openClaimsCount,
    },
  };
}

/**
 * Evaluates the authoritative Risk Tier ('Low' | 'Medium' | 'High') based on:
 * - Severe Sanctions / Fraud: Suspended, Banned, Frozen, Under Investigation, or flagCount >= 2 => ALWAYS 'High'
 * - Compliance Warnings / Elevated Claims: Warning Issued, Review, flagCount === 1, or totalClaimValue > £5k => 'Medium'
 * - Clean accounts with 0 flags and standard history => 'Low'
 */
export function getEffectiveRiskRating(p: Participant): "Low" | "Medium" | "High" {
  if (
    p.status === "Suspended" ||
    p.accountStatus === "Suspended" ||
    p.accountStatus === "Banned" ||
    p.accountStatus === "Frozen" ||
    p.accountStatus === "Under Investigation" ||
    (p.flagCount ?? 0) >= 2 ||
    p.riskRating === "High"
  ) {
    return "High";
  }

  if (
    p.accountStatus === "Warning Issued" ||
    p.status === "Review" ||
    (p.flagCount ?? 0) === 1 ||
    ((p.totalClaimValue ?? 0) > 5000 && (p.totalClaims ?? 0) >= 1) ||
    p.riskRating === "Medium"
  ) {
    return "Medium";
  }

  return "Low";
}

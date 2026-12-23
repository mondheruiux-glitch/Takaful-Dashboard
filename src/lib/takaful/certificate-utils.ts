import { CERTIFICATES, CLAIM_DOCUMENTS, CLAIMS, PARTICIPANTS } from "./mock-data";
import { getSynchronizedContributions, getSynchronizedTransactions } from "./reconciliation-sync";
import { writeJSON } from "./storage";
import type { Certificate, Claim, ClaimDocument, Contribution, Participant, Transaction } from "./types";

export interface CertificateActivity {
  id: string;
  date: string;
  type: "Inception" | "Payment" | "Claim" | "Endorsement" | "Renewal" | "Notice";
  title: string;
  description: string;
  actor: string;
  status?: string;
}

export interface CertificateDetail {
  certificate: Certificate;
  participant?: Participant;
  contributions: Contribution[];
  claims: Claim[];
  documents: ClaimDocument[];
  transactions: Transaction[];
  activities: CertificateActivity[];
  financialStats: {
    totalContributionsCollected: number;
    tabarruMutualPoolPortion: number;
    wakalahManagementPortion: number;
    totalClaimsPaidOut: number;
    claimsRatio: number;
    activeClaimsCount: number;
    paymentHealth: "Healthy" | "Action Required" | "Overdue";
  };
}

export const CUSTOM_CERTS_STORAGE_KEY = "takaful_custom_certificates_v1";
export const CERTIFICATES_SYNC_EVENT = "takaful_certificates_sync";

export function getCustomCertificates(): Certificate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_CERTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getAllCertificates(): Certificate[] {
  const custom = getCustomCertificates();
  return [...CERTIFICATES, ...custom];
}

export function saveNewCertificate(newCert: Certificate): void {
  const current = getCustomCertificates();
  const updated = [newCert, ...current.filter((c) => c.id !== newCert.id)];
  // Throws StorageWriteError so the form can keep its input and offer a retry.
  writeJSON(CUSTOM_CERTS_STORAGE_KEY, updated, { name: CERTIFICATES_SYNC_EVENT, detail: updated });
}

export function generateNextCertificateId(): string {
  const all = getAllCertificates();
  const numbers = all
    .map((c) => {
      const match = c.id.match(/\d+$/);
      return match ? parseInt(match[0], 10) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const max = numbers.length > 0 ? Math.max(...numbers) : 112;
  const nextNum = max + 1;
  return `TK-2024-${nextNum.toString().padStart(4, "0")}`;
}

/**
 * Find certificate by ID (case-insensitive, flexible prefix)
 */
export function getCertificateById(id: string): Certificate | undefined {
  if (!id) return undefined;
  const norm = id.trim().toUpperCase();
  const all = getAllCertificates();

  // Exact or case-insensitive match
  const exact = all.find((c) => c.id.toUpperCase() === norm);
  if (exact) return exact;

  // Partial or participant mapping match
  return all.find(
    (c) =>
      c.id.includes(norm) ||
      c.participantId.toUpperCase() === norm ||
      `P-${norm.replace("TK-2024-", "")}` === c.participantId,
  );
}

/**
 * Get comprehensive certificate detailed profile
 */
export function getCertificateDetail(id: string): CertificateDetail | null {
  const certificate = getCertificateById(id);
  if (!certificate) return null;

  // Find linked participant
  const participant = PARTICIPANTS.find(
    (p) => p.id === certificate.participantId || p.name.toLowerCase() === certificate.participantName.toLowerCase(),
  );

  // Synchronized contributions & transactions
  const allContributions = getSynchronizedContributions();
  const allTransactions = getSynchronizedTransactions();

  // Contributions for this certificate
  let contributions = allContributions.filter(
    (c) => c.certificateId === certificate.id || (participant && c.participantId === participant.id),
  );

  // If only 1 contribution exists in demo data, synthesize historical monthly collection records for full ledger view
  if (contributions.length <= 1) {
    const historicalMonths = [
      {
        id: `CONT-${certificate.id}-2026-07`,
        dueDate: "1 Jul 2026",
        collectedDate: "1 Jul 2026",
        status: "Collected" as const,
      },
      {
        id: `CONT-${certificate.id}-2026-06`,
        dueDate: "1 Jun 2026",
        collectedDate: "1 Jun 2026",
        status: "Collected" as const,
      },
      {
        id: `CONT-${certificate.id}-2026-05`,
        dueDate: "1 May 2026",
        collectedDate: "1 May 2026",
        status: "Collected" as const,
      },
      {
        id: `CONT-${certificate.id}-2026-04`,
        dueDate: "1 Apr 2026",
        collectedDate: "1 Apr 2026",
        status: "Collected" as const,
      },
      {
        id: `CONT-${certificate.id}-2026-03`,
        dueDate: "1 Mar 2026",
        collectedDate: "1 Mar 2026",
        status: "Collected" as const,
      },
      {
        id: `CONT-${certificate.id}-2026-02`,
        dueDate: "1 Feb 2026",
        collectedDate: "1 Feb 2026",
        status: "Collected" as const,
      },
      {
        id: `CONT-${certificate.id}-2026-01`,
        dueDate: "1 Jan 2026",
        collectedDate: "1 Jan 2026",
        status: "Collected" as const,
      },
    ];

    contributions = historicalMonths.map((h) => ({
      id: h.id,
      participantId: certificate.participantId,
      participantName: certificate.participantName,
      certificateId: certificate.id,
      amount: certificate.monthlyContribution,
      dueDate: h.dueDate,
      collectedDate: h.collectedDate,
      method: "Direct Debit",
      status: h.status,
      retryCount: 0,
    }));
  }

  // Transactions for this certificate
  const transactions = allTransactions.filter(
    (t) => t.certificateId === certificate.id || (participant && t.participantId === participant.id),
  );

  // Claims for this certificate
  const claims = CLAIMS.filter(
    (c) => c.certificateId === certificate.id || (participant && c.participantId === participant.id),
  );

  const claimIds = new Set(claims.map((c) => c.id));

  // Documents attached to this certificate or its claims
  const documents = CLAIM_DOCUMENTS.filter(
    (doc) =>
      doc.name.includes(certificate.id) ||
      claimIds.has(doc.claimId) ||
      (participant && doc.uploadedBy.toLowerCase() === participant.name.toLowerCase()),
  );

  // Ensure official certificate document is present in the list
  const hasCertDoc = documents.some((d) => d.name.includes(certificate.id));
  if (!hasCertDoc) {
    documents.unshift({
      id: `DOC-${certificate.id}`,
      claimId: claims[0]?.id || "GENERAL",
      name: `Certificate ${certificate.id} - Policy Schedule.pdf`,
      type: "Certificate",
      uploadedDate: certificate.startDate,
      uploadedBy: "Underwriting System",
      status: "Verified",
      sizeLabel: "1.2 MB",
    });
  }

  // Calculate financial statistics
  const collectedContribs = contributions.filter((c) => c.status === "Collected");
  const totalContributionsCollected = collectedContribs.reduce((acc, c) => acc + c.amount, 0);

  const tabarruRatio = (certificate.tabarruPercentage ?? 85) / 100;
  const tabarruMutualPoolPortion = totalContributionsCollected * tabarruRatio;
  const wakalahManagementPortion = totalContributionsCollected * (1 - tabarruRatio);

  const totalClaimsPaidOut = claims
    .filter((c) => c.status === "Paid")
    .reduce((acc, c) => acc + (c.netSettlementAmount || c.amountApproved || c.amountClaimed || 0), 0);

  const activeClaimsCount = claims.filter((c) => !["Paid", "Rejected"].includes(c.status)).length;

  const hasFailedPayment = contributions.some((c) => c.status === "Failed");
  const paymentHealth = hasFailedPayment ? "Action Required" : "Healthy";

  const claimsRatio =
    totalContributionsCollected > 0 ? Math.round((totalClaimsPaidOut / totalContributionsCollected) * 100) : 0;

  // Build activity log
  const activities: CertificateActivity[] = [
    {
      id: "ACT-01",
      date: certificate.startDate,
      type: "Inception",
      title: "Certificate Inception & Waqf Binding",
      description: `Certificate ${certificate.id} issued with ${certificate.coverType} protection under Shariah Governance Board principles.`,
      actor: "Automated Underwriting Engine",
      status: "Completed",
    },
    {
      id: "ACT-02",
      date: certificate.startDate,
      type: "Payment",
      title: "Direct Debit Mandate Verified",
      description: `BACS Direct Debit mandate registered for monthly collection of £${certificate.monthlyContribution.toFixed(2)}.`,
      actor: "Treasury & Banking Gateway",
      status: "Active",
    },
  ];

  claims.forEach((claim, idx) => {
    activities.push({
      id: `ACT-CLM-${idx}`,
      date: claim.submittedDate,
      type: "Claim",
      title: `Claim Lodged: ${claim.id} (${claim.type})`,
      description: `Participant filed a ${claim.type} claim for £${claim.amountClaimed.toLocaleString()}. Status: ${claim.status}.`,
      actor: claim.assignedHandlerName || "Claims Department",
      status: claim.status,
    });
  });

  if (certificate.status === "Expiring") {
    activities.push({
      id: "ACT-EXP",
      date: "14 Days Prior",
      type: "Renewal",
      title: "Renewal Notice Dispatched",
      description: `Standard 30-day renewal invitation generated and sent to participant registered email.`,
      actor: "Policy Admin Service",
      status: "Pending Response",
    });
  }

  return {
    certificate,
    participant,
    contributions,
    claims,
    documents,
    transactions,
    activities,
    financialStats: {
      totalContributionsCollected,
      tabarruMutualPoolPortion,
      wakalahManagementPortion,
      totalClaimsPaidOut,
      claimsRatio,
      activeClaimsCount,
      paymentHealth,
    },
  };
}

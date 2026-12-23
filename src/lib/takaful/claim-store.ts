/**
 * Claim changes made in this demo (decisions, notes, documents, new claims), layered over the seeded data.
 * Screens read claims only through `buildClaims`, which also applies released payouts.
 * Every mutation re-reads saved data, re-checks the rules and throws StorageWriteError if the save fails.
 */

import { formatFileSize } from "../files";
import { CUSTOM_CERTS_STORAGE_KEY } from "./certificate-utils";
import { addDisciplinaryReport } from "./management-reports";
import { CERTIFICATES, CLAIM_DOCUMENTS, CLAIM_NOTES, CLAIMS, STAFF_MEMBERS } from "./mock-data";
import { PAYOUT_AUDIT_KEY, parseAudit, parseReleasedIds, RELEASED_CLAIMS_KEY } from "./payout-keys";
import { type Actor, canApproveClaim, computeSettlement, isWithHandler, type Settlement } from "./rules";
import { createSyncedSource, isArray, isRecord, parseJSON, readRaw, writeJSON } from "./storage";
import type { Certificate, Claim, ClaimDocument, ClaimNote, ClaimPriority } from "./types";

export const CLAIM_UPDATES_KEY = "takaful_claim_updates_v1";
export const CLAIM_UPDATES_EVENT = "takaful_claim_updates_sync";

export type ClaimPatch = Partial<
  Pick<
    Claim,
    | "status"
    | "grossAssessedAmount"
    | "excessDeducted"
    | "netSettlementAmount"
    | "amountApproved"
    | "assignedHandlerId"
    | "assignedHandlerName"
    | "priority"
    | "lastActivityDate"
    | "lastActivityNote"
    | "rejectionReason"
    | "rejectionDate"
    | "rejectionClause"
    | "rejectionNotes"
  >
> & {
  readonly approvedById?: string;
  readonly approvedByName?: string;
  readonly approvedAt?: string;
  readonly exGratia?: {
    readonly amount: number;
    readonly reason: string;
    readonly byName: string;
    readonly at: string;
  };
  readonly requestedDocuments?: readonly string[];
};

export interface ClaimUpdates {
  readonly patches: Record<string, ClaimPatch>;
  readonly created: Claim[];
  readonly notes: ClaimNote[];
  /** Added later; older saved data may not have it. */
  readonly documents?: ClaimDocument[];
}

const EMPTY_UPDATES: ClaimUpdates = { patches: {}, created: [], notes: [], documents: [] };

const isClaimUpdates = (value: unknown): value is ClaimUpdates =>
  isRecord(value) && isRecord(value.patches) && Array.isArray(value.created) && Array.isArray(value.notes);

export function parseClaimUpdates(raw: string | null): ClaimUpdates {
  return parseJSON(raw, isClaimUpdates, EMPTY_UPDATES);
}

export interface ClaimView extends Claim {
  /** Released by Finance (in takaful_released_claim_ids). */
  readonly released: boolean;
  readonly approvedByName?: string;
  readonly approvedAt?: string;
  readonly exGratia?: ClaimPatch["exGratia"];
  readonly requestedDocuments?: readonly string[];
}

/** Seeded + created claims, with decisions applied, then released payouts shown as Paid. */
export function buildClaims(updates: ClaimUpdates, releasedIds: readonly string[], audit = parseAudit(null)) {
  const base = [...updates.created, ...CLAIMS];
  return base.map((claim): ClaimView => {
    const patched = { ...claim, ...updates.patches[claim.id] };
    const released = releasedIds.includes(claim.id);
    if (!released) return { ...patched, released };
    const entry = audit.find((a) => a.claimId === claim.id);
    return {
      ...patched,
      status: "Paid",
      released,
      bacsReference: entry?.reference ?? patched.bacsReference,
      lastActivityNote: entry
        ? `Paid by BACS ${entry.reference}${entry.coSignedByName ? `, co-signed by ${entry.coSignedByName}` : ""}.`
        : patched.lastActivityNote,
    };
  });
}

export const claimsSource = createSyncedSource({
  keys: [CLAIM_UPDATES_KEY, RELEASED_CLAIMS_KEY, PAYOUT_AUDIT_KEY],
  events: [CLAIM_UPDATES_EVENT, "takaful_payout_sync"],
  build: ([updates, released, audit]) =>
    buildClaims(parseClaimUpdates(updates), parseReleasedIds(released), parseAudit(audit)),
});

/** Notes and documents for claim files. */
export const claimFilesSource = createSyncedSource({
  keys: [CLAIM_UPDATES_KEY],
  events: [CLAIM_UPDATES_EVENT],
  build: ([raw]) => {
    const updates = parseClaimUpdates(raw);
    return {
      notes: [...updates.notes, ...CLAIM_NOTES],
      documents: [...(updates.documents ?? []), ...CLAIM_DOCUMENTS],
    };
  },
});

/** Pass `certificates` from useCertificates() in the UI; mutations read saved certificates themselves. */
export function certificateFor(
  claim: Pick<Claim, "certificateId">,
  certificates: readonly Certificate[] = CERTIFICATES,
): Certificate | undefined {
  return certificates.find((c) => c.id === claim.certificateId);
}

/** Claims staff a claim can be assigned to. Omar's demo user ID is used so his queue stays linked. */
export const CLAIM_HANDLERS = STAFF_MEMBERS.filter((s) => s.role === "claim_handler").map((s) => ({
  id: s.name === "Omar Hassan" ? "U-HAND-001" : s.id,
  name: s.name,
  title: s.title,
}));

/* ─── Mutations ──────────────────────────────────────────────────────────── */

function allCertificates(): Certificate[] {
  const custom = parseJSON(
    readRaw(CUSTOM_CERTS_STORAGE_KEY),
    (v): v is Certificate[] => isArray(v) && v.every((c) => isRecord(c) && typeof c.id === "string"),
    [],
  );
  return [...custom, ...CERTIFICATES];
}

export type MutationResult<T = undefined> = { ok: true; value: T } | { ok: false; reason: string };

const done = <T>(value: T): MutationResult<T> => ({ ok: true, value });
const refuse = (reason: string): MutationResult<never> => ({ ok: false, reason });

function readUpdates() {
  return parseClaimUpdates(readRaw(CLAIM_UPDATES_KEY));
}

function currentClaim(claimId: string) {
  return buildClaims(readUpdates(), parseReleasedIds(readRaw(RELEASED_CLAIMS_KEY))).find((c) => c.id === claimId);
}

const nowISO = () => new Date().toISOString();

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

interface NoteInput {
  readonly text: string;
  readonly isInternal: boolean;
}

/** Apply a patch and any notes in one save. */
function commit(
  actor: Actor,
  claimId: string,
  patch: ClaimPatch,
  notes: readonly NoteInput[] = [],
  docs: ClaimDocument[] = [],
) {
  const updates = readUpdates();
  const at = nowISO();
  const newNotes: ClaimNote[] = notes.map((n, i) => ({
    id: `NOTE-${Date.now()}-${i}`,
    claimId,
    authorId: actor.id,
    authorName: actor.name,
    authorInitials: initials(actor.name),
    authorRole: actor.role,
    text: n.text,
    isInternal: n.isInternal,
    createdAt: at,
  }));
  writeJSON(
    CLAIM_UPDATES_KEY,
    {
      ...updates,
      patches: { ...updates.patches, [claimId]: { ...updates.patches[claimId], ...patch } },
      notes: [...newNotes, ...updates.notes],
      documents: [...docs, ...(updates.documents ?? [])],
    },
    { name: CLAIM_UPDATES_EVENT },
  );
}

const has = (actor: Actor, p: Actor["permissions"][number]) => actor.permissions.includes(p);
const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/** Approve with the certificate's excess. Hands the claim to Finance. */
export function approveClaim(actor: Actor, claimId: string, grossAssessed: number): MutationResult<Settlement> {
  const claim = currentClaim(claimId);
  if (!claim) return refuse("Claim not found.");
  const cert = certificateFor(claim, allCertificates());
  const rule = canApproveClaim(actor, claim, cert);
  if (!rule.ok) return refuse(rule.reason);
  if (!cert) return refuse("No certificate is linked to this claim.");
  if (!(grossAssessed > 0)) return refuse("Enter the assessed amount.");

  const s = computeSettlement(grossAssessed, cert);
  commit(
    actor,
    claimId,
    {
      status: "Approved",
      grossAssessedAmount: s.gross,
      excessDeducted: s.excess,
      netSettlementAmount: s.net,
      amountApproved: s.net,
      approvedById: actor.id,
      approvedByName: actor.name,
      approvedAt: nowISO(),
      lastActivityDate: "Today",
      lastActivityNote: `Approved by ${actor.name}. Sent to Finance for payment.`,
    },
    [
      {
        isInternal: true,
        text: `Approved. Gross assessed ${gbp(s.gross)} − excess ${gbp(s.excess)} = net ${gbp(s.net)}. Sent to Finance.`,
      },
      {
        isInternal: false,
        text: `Your claim ${claimId} has been approved. Assessed repair cost ${gbp(s.gross)}, less your excess of ${gbp(s.excess)}, gives a settlement of ${gbp(s.net)}. Finance will arrange payment by BACS.`,
      },
    ],
  );
  return done(s);
}

export function requestInformation(
  actor: Actor,
  claimId: string,
  input: { documents: readonly string[]; message: string },
): MutationResult {
  const claim = currentClaim(claimId);
  if (!claim) return refuse("Claim not found.");
  if (!has(actor, "manage_claim")) return refuse("Your role can't request information.");
  if (!isWithHandler(claim.status)) return refuse(`A claim that is ${claim.status.toLowerCase()} can't be changed.`);
  if (input.documents.length === 0) return refuse("Choose at least one document to request.");
  commit(
    actor,
    claimId,
    {
      status: "Awaiting Information",
      requestedDocuments: input.documents,
      lastActivityDate: "Today",
      lastActivityNote: `Requested ${input.documents.length} document${input.documents.length === 1 ? "" : "s"} from the participant.`,
    },
    [{ isInternal: false, text: `${input.message.trim()}\n\nPlease provide:\n• ${input.documents.join("\n• ")}` }],
  );
  return done(undefined);
}

export function rejectClaim(
  actor: Actor,
  claimId: string,
  input: { grounds: readonly string[]; clauses: readonly string[]; explanation: string; confirmed: boolean },
): MutationResult {
  const claim = currentClaim(claimId);
  if (!claim) return refuse("Claim not found.");
  if (!has(actor, "approve_claim")) return refuse("Your role can't decide claims.");
  if (!isWithHandler(claim.status)) return refuse(`A claim that is ${claim.status.toLowerCase()} can't be rejected.`);
  if (input.grounds.length === 0 && !input.explanation.trim())
    return refuse("Choose a ground or write an explanation.");
  if (!input.confirmed) return refuse("Confirm the declaration to reject this claim.");
  commit(
    actor,
    claimId,
    {
      status: "Rejected",
      rejectionReason: input.grounds.join("; ") || "Custom ground",
      rejectionClause: input.clauses.join("; "),
      rejectionNotes: input.explanation.trim(),
      rejectionDate: nowISO(),
      netSettlementAmount: 0,
      amountApproved: 0,
      lastActivityDate: "Today",
      lastActivityNote: `Rejected by ${actor.name}.`,
    },
    [
      { isInternal: true, text: `Rejected. Grounds: ${input.grounds.join("; ") || "custom"}.` },
      {
        isInternal: false,
        text: `We're unable to pay claim ${claimId}.\n\n${input.explanation.trim()}\n\nRelevant clauses: ${input.clauses.join("; ") || "see decision letter"}. You can reply here if you have new evidence.`,
      },
    ],
  );
  return done(undefined);
}

export function reopenClaim(actor: Actor, claimId: string): MutationResult {
  const claim = currentClaim(claimId);
  if (!claim) return refuse("Claim not found.");
  if (!has(actor, "manage_claim")) return refuse("Your role can't reopen claims.");
  if (claim.status !== "Rejected") return refuse("Only rejected claims can be reopened.");
  commit(
    actor,
    claimId,
    {
      status: "Under Review",
      rejectionReason: undefined,
      rejectionClause: undefined,
      rejectionNotes: undefined,
      rejectionDate: undefined,
      lastActivityDate: "Today",
      lastActivityNote: `Reopened by ${actor.name} for further review.`,
    },
    [{ isInternal: true, text: "Reopened for further review." }],
  );
  return done(undefined);
}

export function reassignClaim(
  actor: Actor,
  claimId: string,
  input: { handlerId: string; priority: ClaimPriority },
): MutationResult {
  const claim = currentClaim(claimId);
  if (!claim) return refuse("Claim not found.");
  if (!has(actor, "reassign_claim")) return refuse("Your role can't reassign claims.");
  if (!isWithHandler(claim.status)) return refuse("Only open claims can be reassigned.");
  const handler = CLAIM_HANDLERS.find((h) => h.id === input.handlerId);
  if (!handler) return refuse("Choose a handler.");
  commit(
    actor,
    claimId,
    {
      assignedHandlerId: handler.id,
      assignedHandlerName: handler.name,
      priority: input.priority,
      lastActivityDate: "Today",
      lastActivityNote: `Assigned to ${handler.name} (${input.priority} priority) by ${actor.name}.`,
    },
    [{ isInternal: true, text: `Reassigned to ${handler.name}, ${input.priority} priority.` }],
  );
  return done(undefined);
}

/**
 * Record a discretionary ex-gratia award. The claim becomes Approved for that amount with no excess;
 * payment then follows the normal rules (co-signature over £10,000).
 */
export function awardExGratia(
  actor: Actor,
  claimId: string,
  input: { amount: number; reason: string; notes: string },
): MutationResult {
  const claim = currentClaim(claimId);
  if (!claim) return refuse("Claim not found.");
  if (!has(actor, "authorize_ex_gratia")) return refuse("Your role can't award ex-gratia payments.");
  if (claim.status === "Paid" || claim.released) return refuse("This claim has already been paid.");
  if (claim.status === "Approved") return refuse("This claim is already approved for payment.");
  if (!(input.amount > 0)) return refuse("Enter an amount above £0.");
  const amount = Math.round(input.amount * 100) / 100;
  commit(
    actor,
    claimId,
    {
      status: "Approved",
      grossAssessedAmount: amount,
      excessDeducted: 0,
      netSettlementAmount: amount,
      amountApproved: amount,
      approvedById: actor.id,
      approvedByName: actor.name,
      approvedAt: nowISO(),
      exGratia: { amount, reason: input.reason, byName: actor.name, at: nowISO() },
      lastActivityDate: "Today",
      lastActivityNote: `Ex-gratia award of ${gbp(amount)} (${input.reason}) by ${actor.name}. Sent to Finance.`,
    },
    [
      {
        isInternal: true,
        text: `Ex-gratia award ${gbp(amount)}. Basis: ${input.reason}.${input.notes.trim() ? `\n${input.notes.trim()}` : ""}`,
      },
      {
        isInternal: false,
        text: `Following a review, we've agreed a goodwill (ex-gratia) payment of ${gbp(amount)} on claim ${claimId}. Finance will arrange payment by BACS.`,
      },
    ],
  );
  return done(undefined);
}

export function addClaimNote(actor: Actor, claimId: string, text: string, isInternal: boolean): MutationResult {
  if (!text.trim()) return refuse("Write a message first.");
  if (isInternal && !has(actor, "create_internal_notes")) return refuse("Your role can't add internal notes.");
  if (!isInternal && !has(actor, "send_participant_message")) return refuse("Your role can't message participants.");
  if (!currentClaim(claimId)) return refuse("Claim not found.");
  commit(actor, claimId, {}, [{ text: text.trim(), isInternal }]);
  return done(undefined);
}

/** Add one or more files to the claim's documents. Saves the name and size of each file. */
export function addClaimDocuments(
  actor: Actor,
  claimId: string,
  input: { files: readonly StoredFile[]; type: ClaimDocument["type"] },
): MutationResult {
  if (!has(actor, "manage_claim")) return refuse("Your role can't add documents.");
  if (input.files.length === 0) return refuse("Choose at least one file.");
  if (!currentClaim(claimId)) return refuse("Claim not found.");
  const uploadedDate = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const now = Date.now();
  const note =
    input.files.length === 1
      ? `Document added: ${input.files[0].name}.`
      : `${input.files.length} documents added.`;
  commit(
    actor,
    claimId,
    { lastActivityDate: "Today", lastActivityNote: note },
    [],
    input.files.map((file, i) => ({
      id: `CDOC-${now}-${i}`,
      claimId,
      name: file.name,
      type: input.type,
      uploadedDate,
      uploadedBy: actor.name,
      status: "Received",
      sizeLabel: formatFileSize(file.sizeBytes),
    })),
  );
  return done(undefined);
}

/** Refer the participant to Management. Saves a real referral and an internal note on the claim. */
export function referParticipant(
  actor: Actor,
  claimId: string,
  input: { category: string; severity: string; recommendedAction: string; summary: string; evidence: string },
): MutationResult<string> {
  if (!has(actor, "flag_participant")) return refuse("Your role can't refer participants.");
  const claim = currentClaim(claimId);
  if (!claim) return refuse("Claim not found.");
  if (!input.summary.trim()) return refuse("Describe what happened.");
  const report = addDisciplinaryReport({
    participantId: claim.participantId,
    participantName: claim.participantName,
    source: "claim_handler",
    reporterName: actor.name,
    reporterRole: "Claims",
    category: input.category,
    notes: `${input.summary.trim()}${input.evidence.trim() ? `\n\nEvidence: ${input.evidence.trim()}` : ""}\n\nSeverity: ${input.severity}. Recommended: ${input.recommendedAction}. Claim: ${claimId}.`,
    auditReference: claimId,
    amount: claim.amountClaimed,
  });
  commit(actor, claimId, {}, [
    { isInternal: true, text: `Referred to Management (${report.id}): ${input.category}, ${input.severity} severity.` },
  ]);
  return done(report.id);
}

export interface NewClaimInput {
  readonly certificateId: string;
  readonly type: Claim["type"];
  readonly incidentDate: string;
  readonly description: string;
  readonly amountClaimed: number;
  readonly safeToStay: boolean;
  readonly ongoing: boolean;
  readonly emergencyServices: boolean;
  readonly thirdParties: string;
  readonly files: readonly StoredFile[];
}

/** A chosen file: its name and size. The contents are not uploaded from the browser. */
export interface StoredFile {
  readonly name: string;
  readonly sizeBytes: number;
}

/** Log a new claim (intake by phone or post). Assigned to the handler who logs it, otherwise Omar Hassan. */
export function createClaim(actor: Actor, input: NewClaimInput): MutationResult<string> {
  if (!(has(actor, "create_claim") || has(actor, "manage_claim"))) return refuse("Your role can't log claims.");
  const cert = allCertificates().find((c) => c.id === input.certificateId);
  if (!cert) return refuse("Choose the participant’s certificate.");
  if (cert.status === "Cancelled") return refuse("This certificate is cancelled.");
  if (!input.incidentDate) return refuse("Enter the incident date.");
  if (new Date(input.incidentDate) > new Date()) return refuse("The incident date can’t be in the future.");
  if (input.description.trim().length < 20) return refuse("Describe what happened in at least 20 characters.");
  if (!(input.amountClaimed > 0)) return refuse("Enter the estimated amount.");

  const updates = readUpdates();
  const existing = [...updates.created, ...CLAIMS].map((c) => Number(c.id.match(/(\d+)$/)?.[1] ?? 0));
  const id = `CLM-2024-${String(Math.max(0, ...existing) + 1).padStart(4, "0")}`;
  const handler =
    actor.role === "claim_handler" ? { id: actor.id, name: actor.name } : { id: "U-HAND-001", name: "Omar Hassan" };
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const incident = new Date(input.incidentDate).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  let priority: Claim["priority"] = input.amountClaimed > 10_000 ? "High" : "Medium";
  if (!input.safeToStay || input.ongoing) priority = "Critical";

  const claim: Claim = {
    id,
    participantId: cert.participantId,
    participantName: cert.participantName,
    certificateId: cert.id,
    propertyAddress: cert.propertyAddress,
    coverType: cert.coverType,
    type: input.type,
    incidentDate: incident,
    submittedDate: today,
    description: input.description.trim(),
    amountClaimed: Math.round(input.amountClaimed * 100) / 100,
    priority,
    status: "Submitted",
    assignedHandlerId: handler.id,
    assignedHandlerName: handler.name,
    daysOpen: 0,
    lastActivityDate: "Today",
    lastActivityNote: `Logged by ${actor.name}.`,
  };
  const safety = [
    input.safeToStay ? "Property safe to stay in" : "NOT safe to stay in",
    input.ongoing ? "damage ongoing" : "damage not ongoing",
    input.emergencyServices ? "emergency services attended" : "no emergency services",
  ].join("; ");
  const docs: ClaimDocument[] = input.files.map((file, i) => ({
    id: `CDOC-${Date.now()}-${i}`,
    claimId: id,
    name: file.name,
    type: "Evidence",
    uploadedDate: today,
    uploadedBy: actor.name,
    status: "Received",
    sizeLabel: formatFileSize(file.sizeBytes),
  }));
  writeJSON(
    CLAIM_UPDATES_KEY,
    {
      ...updates,
      created: [claim, ...updates.created],
      documents: [...docs, ...(updates.documents ?? [])],
      notes: [
        {
          id: `NOTE-${Date.now()}`,
          claimId: id,
          authorId: actor.id,
          authorName: actor.name,
          authorInitials: initials(actor.name),
          authorRole: actor.role,
          text: `Claim logged. ${safety}.${input.thirdParties.trim() ? ` Third parties: ${input.thirdParties.trim()}.` : ""}`,
          isInternal: true,
          createdAt: nowISO(),
        },
        ...updates.notes,
      ],
    },
    { name: CLAIM_UPDATES_EVENT },
  );
  return done(id);
}

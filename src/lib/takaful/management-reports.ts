import { createSyncedSource, isArray, readJSON, writeJSON } from "./storage";

export interface DisciplinaryReport {
  id: string;
  participantId: string;
  participantName: string;
  source: "claim_handler" | "finance";
  reporterName: string;
  reporterRole: string;
  category: string;
  notes: string;
  auditReference?: string;
  amount?: number;
  createdAt: string;
  status: "Pending Management Review" | "Pre-Action Taken" | "Suspended" | "Banned" | "Dismissed";
  preActionDetails?: {
    action: string;
    date: string;
    takenBy: string;
    notes: string;
  };
  finalActionDetails?: {
    action: string;
    date: string;
    takenBy: string;
    notes: string;
  };
}

export const REPORTS_STORAGE_KEY = "takaful_management_reports_v3";
const STORAGE_KEY = REPORTS_STORAGE_KEY;
export const REPORTS_SYNC_EVENT = "takaful_reports_sync";

export const INITIAL_REPORTS: DisciplinaryReport[] = [
  {
    id: "REP-2026-001",
    participantId: "P-0098",
    participantName: "Maryam Patel",
    source: "claim_handler",
    reporterName: "Omar Hassan",
    reporterRole: "Senior Claims Specialist",
    category: "High-frequency claims anomaly / conflicting quotes",
    notes:
      "Participant submitted 3 separate claims in 9 months totaling £18,450. Inconsistent contractor quotes identified for roof and bicycle claims.",
    createdAt: "01 Oct 2026, 14:20",
    status: "Pending Management Review",
  },
  {
    id: "REP-2026-002",
    participantId: "P-0019",
    participantName: "Khalid Rahman",
    source: "finance",
    reporterName: "Amira Siddiqui",
    reporterRole: "Head of Treasury & Payouts",
    category: "Direct Debit Mandate Default / Repeated BACS Failure",
    auditReference: "BACS-MAND-8808 / RETRY-2",
    amount: 48.0,
    notes:
      'Direct Debit mandate failed twice consecutively with "Instruction Cancelled by Payer". Unpaid balance £96.00 accumulating in mutual pool ledger.',
    createdAt: "02 Oct 2026, 09:15",
    status: "Pending Management Review",
  },
  {
    id: "REP-2026-003",
    participantId: "P-0055",
    participantName: "Ibrahim Al-Sayed",
    source: "claim_handler",
    reporterName: "Omar Hassan",
    reporterRole: "Senior Claims Specialist",
    category: "Undeclared structural alterations & commercial occupancy",
    notes: "Failure to declare commercial occupancy extension in prompt timeframe. Formal compliance review requested.",
    createdAt: "03 Oct 2026, 11:30",
    status: "Pending Management Review",
  },
];

const isReportList = (value: unknown): value is DisciplinaryReport[] =>
  isArray(value) && value.length > 0 && value.every((r) => typeof r === "object" && r !== null && "id" in r);

/** Parse a raw stored value. Missing, empty or corrupt data falls back to the seeded referrals. Never writes. */
export function parseStoredReports(raw: string | null): DisciplinaryReport[] {
  if (raw === null) return INITIAL_REPORTS;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isReportList(parsed) ? parsed : INITIAL_REPORTS;
  } catch {
    return INITIAL_REPORTS;
  }
}

/** Referrals for React (useSyncExternalStore). Same-tab event and cross-tab storage changes. */
export const reportsSource = createSyncedSource({
  keys: [STORAGE_KEY],
  events: [REPORTS_SYNC_EVENT],
  build: ([raw]) => parseStoredReports(raw ?? null),
});

/** Current referrals. Safe to call during render: it reads only. */
export function getStoredReports(): DisciplinaryReport[] {
  return readJSON(STORAGE_KEY, isReportList, INITIAL_REPORTS);
}

/** Save and broadcast. Throws StorageWriteError if the browser refuses the write. */
export function saveReports(reports: DisciplinaryReport[]) {
  writeJSON(STORAGE_KEY, reports, { name: REPORTS_SYNC_EVENT, detail: reports });
}

function nextReportId(current: DisciplinaryReport[]) {
  const max = current.reduce((m, r) => {
    const n = Number(r.id.replace(/\D/g, "").slice(-3));
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return `REP-2026-${String(max + 1).padStart(3, "0")}`;
}

export function addDisciplinaryReport(
  report: Omit<DisciplinaryReport, "id" | "createdAt" | "status">,
): DisciplinaryReport {
  const current = getStoredReports();
  const newReport: DisciplinaryReport = {
    ...report,
    id: nextReportId(current),
    createdAt: new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    status: "Pending Management Review",
  };

  const updated = [newReport, ...current];
  saveReports(updated);
  return newReport;
}

export function applyManagementPreAction(
  reportId: string,
  action: string,
  notes: string,
  actor = "Ahmed Khan (Operations Director)",
): DisciplinaryReport | null {
  const current = getStoredReports();
  const now = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  let modified: DisciplinaryReport | null = null;
  const updated = current.map((r) => {
    if (r.id === reportId) {
      modified = {
        ...r,
        status: "Pre-Action Taken" as const,
        preActionDetails: {
          action,
          date: now,
          takenBy: actor,
          notes,
        },
      };
      return modified;
    }
    return r;
  });

  if (modified) {
    saveReports(updated);
  }
  return modified;
}

export function applyManagementFinalAction(
  reportId: string,
  action: "Suspend Account" | "Permanent Ban" | "Dismiss Referral",
  notes: string,
  actor = "Ahmed Khan (Operations Director)",
): DisciplinaryReport | null {
  const current = getStoredReports();
  const now = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const FINAL_STATUS = {
    "Suspend Account": "Suspended",
    "Permanent Ban": "Banned",
    "Dismiss Referral": "Dismissed",
  } as const;
  const nextStatus = FINAL_STATUS[action];

  let modified: DisciplinaryReport | null = null;
  const updated = current.map((r) => {
    if (r.id === reportId) {
      modified = {
        ...r,
        status: nextStatus,
        finalActionDetails: {
          action,
          date: now,
          takenBy: actor,
          notes,
        },
      };
      return modified;
    }
    return r;
  });

  if (modified) {
    saveReports(updated);
  }
  return modified;
}

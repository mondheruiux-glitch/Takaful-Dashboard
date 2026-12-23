/**
 * Participant account standing. Combines the seeded PARTICIPANTS, direct account actions saved here,
 * and outcomes of Management referrals (from the reports store).
 */

import {
  type DisciplinaryReport,
  parseStoredReports,
  REPORTS_STORAGE_KEY,
  REPORTS_SYNC_EVENT,
} from "./management-reports";
import { PARTICIPANTS } from "./mock-data";
import { createSyncedSource, isRecord, parseJSON } from "./storage";
import type { Participant } from "./types";

export const PARTICIPANT_ACTIONS_KEY = "takaful_participant_actions_v1";
export const PARTICIPANT_ACTIONS_EVENT = "takaful_participant_actions_sync";

type AccountStatus = NonNullable<Participant["accountStatus"]>;

export interface AccountAction {
  readonly accountStatus: AccountStatus;
  readonly reason: string;
  readonly at: string;
  readonly byName: string;
}

export interface ParticipantActions {
  readonly created: Participant[];
  readonly actions: Record<string, AccountAction>;
}

const EMPTY: ParticipantActions = { created: [], actions: {} };

const isParticipantActions = (value: unknown): value is ParticipantActions =>
  isRecord(value) && Array.isArray(value.created) && isRecord(value.actions);

export const parseParticipantActions = (raw: string | null) => parseJSON(raw, isParticipantActions, EMPTY);

/** How a referral outcome changes account standing. Dismissed referrals change nothing. */
const PRE_ACTION_STATUS: Record<string, AccountStatus> = {
  "Formal Warning Notice": "Warning Issued",
  "Freeze Claims Payouts": "Frozen",
  "Pause Direct Debit": "Under Investigation",
  "Forensic Audit": "Under Investigation",
};

function statusFromReport(report: DisciplinaryReport): AccountAction | undefined {
  if (report.status === "Suspended" && report.finalActionDetails) {
    const d = report.finalActionDetails;
    return { accountStatus: "Suspended", reason: d.notes || d.action, at: d.date, byName: d.takenBy };
  }
  if (report.status === "Banned" && report.finalActionDetails) {
    const d = report.finalActionDetails;
    return { accountStatus: "Banned", reason: d.notes || d.action, at: d.date, byName: d.takenBy };
  }
  if (report.status === "Pre-Action Taken" && report.preActionDetails) {
    const d = report.preActionDetails;
    const status = PRE_ACTION_STATUS[d.action];
    return status ? { accountStatus: status, reason: d.notes || d.action, at: d.date, byName: d.takenBy } : undefined;
  }
  return undefined;
}

const FINAL_STATUSES: readonly AccountStatus[] = ["Suspended", "Banned"];

function decisionTime(date: string) {
  const parsed = Date.parse(date.replace(",", ""));
  return Number.isNaN(parsed) ? 0 : parsed;
}

/** The account outcome that applies from a participant's referrals, if any. */
export function pickAccountOutcome(reports: readonly DisciplinaryReport[]): AccountAction | undefined {
  const outcomes = reports.map(statusFromReport).filter((a): a is AccountAction => a !== undefined);
  const latest = (list: AccountAction[]) => [...list].sort((a, b) => decisionTime(b.at) - decisionTime(a.at))[0];
  const finals = outcomes.filter((o) => FINAL_STATUSES.includes(o.accountStatus));
  return finals.length > 0 ? latest(finals) : latest(outcomes);
}

export interface ParticipantView extends Participant {
  readonly lastAccountAction?: AccountAction;
}

export function buildParticipants(actions: ParticipantActions, reports: readonly DisciplinaryReport[]) {
  return [...actions.created, ...PARTICIPANTS].map((p): ParticipantView => {
    // A suspension or ban outranks interim actions; within each group the latest decision wins.
    const fromReport = pickAccountOutcome(reports.filter((r) => r.participantId === p.id));
    const direct = actions.actions[p.id];
    const latest = direct ?? fromReport;
    if (!latest) return p;
    return {
      ...p,
      accountStatus: latest.accountStatus,
      accountActionReason: latest.reason,
      accountActionDate: latest.at,
      accountActionBy: latest.byName,
      lastAccountAction: latest,
    };
  });
}

export const participantsSource = createSyncedSource({
  keys: [PARTICIPANT_ACTIONS_KEY, REPORTS_STORAGE_KEY],
  events: [PARTICIPANT_ACTIONS_EVENT, REPORTS_SYNC_EVENT],
  build: ([actions, reports]) => buildParticipants(parseParticipantActions(actions), parseStoredReports(reports)),
});

/**
 * The only source for headline figures. Every figure carries its definition and period so the UI can label it.
 * Corrections versus the original app are noted inline.
 */

import { CLAIMS_TREND, CONTRIBUTION_TREND, PARTICIPANT_GROWTH, POOL, POOL_HISTORY, STAFF_MEMBERS } from "./mock-data";

export const PERIOD_LABEL = POOL.periodLabel; // "Jul 2026"

export interface Metric {
  readonly value: number;
  readonly definition: string;
}

function last<T>(items: readonly T[]): T {
  const item = items[items.length - 1];
  if (item === undefined) throw new Error("metrics: empty series");
  return item;
}

function previous<T>(items: readonly T[]): T {
  const item = items[items.length - 2];
  if (item === undefined) throw new Error("metrics: series needs two points");
  return item;
}

const average = (values: readonly number[]) => values.reduce((s, v) => s + v, 0) / values.length;

/* ─── Pool ───────────────────────────────────────────────────────────────── */

export const poolBalance: Metric = {
  value: POOL.balance,
  definition: `Month-end balance · ${PERIOD_LABEL}`,
};

const previousPoolBalance = previous(POOL_HISTORY).balance;

/** +4.1% (+£19,150) Jun → Jul. The original app showed +4.8%. */
export const poolChange = {
  amount: POOL.balance - previousPoolBalance,
  pct: ((POOL.balance - previousPoolBalance) / previousPoolBalance) * 100,
  definition: "Change since June",
};

/** 5.2×. Pool ÷ claims paid. Not a regulatory solvency ratio; the original app called it a reserve ratio. */
export const claimsCover: Metric = {
  value: POOL.balance / POOL.totalClaimsPaid,
  definition: "Pool ÷ claims paid to date",
};

/** 15.0%. The original app showed a 41.2% "loss ratio" with no source. */
export const claimsToContributions: Metric = {
  value: POOL.totalClaimsPaid / POOL.totalContributions,
  definition: "Claims paid ÷ contributions to date",
};

/** 70 / 15 / 15 contribution split, from POOL. Pound balances are reported separately. */
export const contributionSplit = [
  { key: "participantFund", label: "Participant fund", pct: POOL.participantFundPct, token: "chart-1" },
  { key: "claimsReserve", label: "Claims reserve", pct: POOL.claimsReservePct, token: "chart-2" },
  { key: "wakalaFee", label: "Wakala fee", pct: POOL.wakalaFeePct, token: "chart-3" },
] as const;

export const reportedBalances = {
  participantFund: POOL.balance,
  claimsReserve: POOL.claimsReserve,
  wakalaFeesToDate: POOL.totalWakalaFees,
  contributionsToDate: POOL.totalContributions,
  claimsPaidToDate: POOL.totalClaimsPaid,
};

/* ─── Contributions ──────────────────────────────────────────────────────── */

const julyContributions = last(CONTRIBUTION_TREND);

/** 97.1% by value: £59,600 collected of £61,400 due. */
export const collectionRate = {
  value: julyContributions.collected / julyContributions.total,
  collected: julyContributions.collected,
  due: julyContributions.total,
  failed: julyContributions.failed,
  definition: `Collected ÷ due by value · ${PERIOD_LABEL}`,
};

/* ─── Members and claims ─────────────────────────────────────────────────── */

export const activeParticipants: Metric = {
  value: last(PARTICIPANT_GROWTH).participants,
  definition: `Active certificates · ${PERIOD_LABEL}`,
};

export const participantGrowth = {
  added: last(PARTICIPANT_GROWTH).participants - previous(PARTICIPANT_GROWTH).participants,
  definition: "New since June",
};

const julyClaims = last(CLAIMS_TREND);

export const claimsThisMonth = {
  count: julyClaims.count,
  value: julyClaims.value,
  definition: `Claims submitted · ${PERIOD_LABEL}`,
};

/* ─── Staff ──────────────────────────────────────────────────────────────── */

const slaRates = (role?: string) =>
  STAFF_MEMBERS.filter((s) => (role ? s.role === role : true) && typeof s.slaRate === "number").map(
    (s) => s.slaRate as number,
  );

/** 96.2% across all staff. The original app showed 96.8% as "team" and 96.2% as "handlers". */
export const staffSla: Metric = {
  value: average(slaRates()),
  definition: "Average SLA met · all staff",
};

/** 94.6% across claims handlers. */
export const handlerSla: Metric = {
  value: average(slaRates("claim_handler")),
  definition: "Average SLA met · claims handlers",
};

/* ─── Named demo constants (no source data behind them) ──────────────────── */

export const DEMO_SURPLUS = {
  amount: 28_450,
  eligibleMembers: 1_142,
  definition: "Year-end surplus · FY 2026 · estimate",
};

export const DEMO_HANDLING_TIME = {
  averageDays: 6.2,
  definition: "Your average handling time · estimate",
};

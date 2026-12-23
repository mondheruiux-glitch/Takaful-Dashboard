"use client";

import { useSyncExternalStore } from "react";

import { claimFilesSource, claimsSource } from "@/lib/takaful/claim-store";
import { contributionsSource } from "@/lib/takaful/dd-store";
import { ledgerSource, surplusSource } from "@/lib/takaful/fund-store";
import { reportsSource } from "@/lib/takaful/management-reports";
import { participantsSource } from "@/lib/takaful/participant-store";
import { payoutSource } from "@/lib/takaful/payout-store";
import {
  certificatesSource,
  notificationStateSource,
  settingsSource,
  staffSource,
  ticketsSource,
} from "@/lib/takaful/records-store";
import type { SyncedSource } from "@/lib/takaful/storage";

function useSource<T>(source: SyncedSource<T>): T {
  return useSyncExternalStore(source.subscribe, source.getSnapshot, source.getServerSnapshot);
}

/** All claims: seeded + created, with decisions and released payouts applied. */
export const useClaims = () => useSource(claimsSource);
/** Notes and documents across claim files. */
export const useClaimFiles = () => useSource(claimFilesSource);
/** Payout queue, requests and audit trail. */
export const usePayouts = () => useSource(payoutSource);
/** Management referrals. */
export const useReports = () => useSource(reportsSource);
/** Contributions with Direct Debit actions and reconciliation applied. */
export const useContributions = () => useSource(contributionsSource);
/** Participants with account actions and referral outcomes applied. */
export const useParticipants = () => useSource(participantsSource);

/** Treasury ledger: seeded transactions with reconciliation, plus released payouts. */
export const useLedger = () => useSource(ledgerSource);
/** Surplus distribution decision, if one has been recorded. */
export const useSurplus = () => useSource(surplusSource);

/** Seeded certificates plus those created in this browser. */
export const useCertificates = () => useSource(certificatesSource);
/** Staff with access changes applied. */
export const useStaff = () => useSource(staffSource);
/** Support tickets (original key and format). */
export const useTickets = () => useSource(ticketsSource);
/** Read and dismissed notifications, shared by the bell and the Notifications page. */
export const useNotificationState = () => useSource(notificationStateSource);
/** Profile, preferences and organisation settings. */
export const useSettings = () => useSource(settingsSource);

/** True once mounted in the browser; use to avoid rendering storage-derived text on the server. */
const noopSubscribe = () => () => undefined;
export const useHydrated = (): boolean =>
  useSyncExternalStore<boolean>(
    noopSubscribe,
    () => true,
    () => false,
  );

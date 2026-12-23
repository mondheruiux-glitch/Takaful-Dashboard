import { CONTRIBUTIONS, TRANSACTIONS } from "./mock-data";
import { isBulkReconcilable } from "./rules";
import { isStringArray, parseJSON, readJSON, removeKey, writeJSON } from "./storage";
import type { Contribution, Transaction } from "./types";

export const RECONCILED_TX_STORAGE_KEY = "takaful_reconciled_tx_ids";
export const SYNC_EVENT_NAME = "takaful_reconciliation_sync";

/**
 * Returns true if the transaction and contribution represent the same participant/certificate/amount/record.
 */
export function isMatchingTxAndContribution(tx: Transaction, contrib: Contribution): boolean {
  // Direct ID digit match (e.g. TXN-8808 <-> CONT-2024-8808)
  const txDigits = tx.id.replace(/\D/g, "");
  const contribDigits = contrib.id.replace(/\D/g, "");
  if (txDigits && contribDigits && txDigits === contribDigits) {
    return true;
  }

  // Certificate ID match
  if (tx.certificateId && contrib.certificateId && tx.certificateId === contrib.certificateId) {
    return true;
  }

  // Participant ID match + amount match
  if (
    tx.participantId &&
    contrib.participantId &&
    tx.participantId === contrib.participantId &&
    Math.abs(tx.amount - contrib.amount) < 0.01
  ) {
    return true;
  }

  // Reference contains certificate suffix
  if (tx.reference && contrib.certificateId) {
    const certSuffix = contrib.certificateId.slice(-4);
    if (tx.reference.includes(certSuffix)) {
      return true;
    }
  }

  return false;
}

/** Parse a raw stored value; corrupt data counts as nothing reconciled. */
export function parseReconciledTxIds(raw: string | null): string[] {
  return parseJSON(raw, isStringArray, []);
}

/**
 * Get the list of reconciled transaction IDs from localStorage.
 */
export function getStoredReconciledTxIds(): string[] {
  return readJSON(RECONCILED_TX_STORAGE_KEY, isStringArray, []);
}

/**
 * Save reconciled transaction IDs to localStorage and broadcast an event. Throws StorageWriteError on failure.
 */
export function saveReconciledTxIds(ids: string[]): void {
  const uniqueIds = Array.from(new Set(ids));
  writeJSON(RECONCILED_TX_STORAGE_KEY, uniqueIds, { name: SYNC_EVENT_NAME, detail: { reconciledIds: uniqueIds } });
}

/**
 * Get synchronized transactions by merging base mock transactions with stored reconciliation status.
 */
export function getSynchronizedTransactions(): Transaction[] {
  const reconciledIds = getStoredReconciledTxIds();
  return TRANSACTIONS.map((tx) => {
    if (reconciledIds.includes(tx.id)) {
      return {
        ...tx,
        status: "Reconciled",
        reconciled: true,
      };
    }
    return tx;
  });
}

/**
 * Get synchronized contributions by checking if any matching transaction has been reconciled.
 */
export function getSynchronizedContributions(): Contribution[] {
  const reconciledIds = getStoredReconciledTxIds();

  return CONTRIBUTIONS.map((contrib) => {
    // Find if any transaction matching this contribution has been reconciled
    const isReconciled = TRANSACTIONS.some((tx) => {
      if (!reconciledIds.includes(tx.id)) return false;
      return isMatchingTxAndContribution(tx, contrib);
    });

    if (isReconciled) {
      return {
        ...contrib,
        status: "Collected",
        collectedDate: contrib.collectedDate ?? contrib.dueDate ?? "1 Jul 2026",
      };
    }

    return contrib;
  });
}

/**
 * Mark a single transaction as reconciled and update related contributions.
 */
export function reconcileTransaction(txId: string): { matchingContrib?: Contribution; updatedTxIds: string[] } {
  const current = getStoredReconciledTxIds();
  const next = Array.from(new Set([...current, txId]));
  saveReconciledTxIds(next);

  const tx = TRANSACTIONS.find((t) => t.id === txId);
  let matchingContrib: Contribution | undefined;
  if (tx) {
    matchingContrib = CONTRIBUTIONS.find((c) => isMatchingTxAndContribution(tx, c));
  }

  return { matchingContrib, updatedTxIds: next };
}

/**
 * Mark multiple transactions as reconciled.
 */
export function reconcileBatchTransactions(txIds: string[]): string[] {
  const current = getStoredReconciledTxIds();
  // Bulk reconcile skips failed collections; those need an individual, confirmed reconcile.
  const eligible = txIds.filter((id) => {
    const tx = TRANSACTIONS.find((t) => t.id === id);
    return tx ? isBulkReconcilable(tx) : false;
  });
  const next = Array.from(new Set([...current, ...eligible]));
  saveReconciledTxIds(next);
  return next;
}

/**
 * Reconcile a contribution directly from the contributions page or drawer.
 * This also reconciles the corresponding transaction in the Treasury Cash Book.
 */
export function reconcileContribution(contribId: string): { matchingTx?: Transaction; updatedTxIds: string[] } {
  const contrib = CONTRIBUTIONS.find((c) => c.id === contribId);
  const current = getStoredReconciledTxIds();
  let updatedTxIds = current;
  let matchingTx: Transaction | undefined;

  if (contrib) {
    matchingTx = TRANSACTIONS.find((t) => isMatchingTxAndContribution(t, contrib));
    if (matchingTx) {
      updatedTxIds = Array.from(new Set([...current, matchingTx.id]));
      saveReconciledTxIds(updatedTxIds);
    } else {
      // If no direct transaction found, create an identifier representation
      const syntheticTxId = `TXN-${contrib.id.replace(/\D/g, "")}`;
      updatedTxIds = Array.from(new Set([...current, syntheticTxId]));
      saveReconciledTxIds(updatedTxIds);
    }
  }

  return { matchingTx, updatedTxIds };
}

/**
 * Reset all reconciliations back to mock data defaults.
 */
export function resetAllReconciliations(): void {
  removeKey(RECONCILED_TX_STORAGE_KEY, { name: SYNC_EVENT_NAME, detail: { reconciledIds: [] } });
}

export { isBulkReconcilable };

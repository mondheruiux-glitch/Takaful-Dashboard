import { downloadCsv } from "@/lib/csv";
import type { PayoutQueueItem } from "@/lib/takaful/payout-store";

export function exportPayoutQueue(items: readonly PayoutQueueItem[]) {
  downloadCsv(
    `payout-queue-${new Date().toISOString().slice(0, 10)}.csv`,
    ["Claim", "Participant", "Gross (GBP)", "Excess (GBP)", "Net (GBP)", "Needs co-sign", "Requested by"],
    items.map(({ claim, net, dual, request }) => [
      claim.id,
      claim.participantName,
      claim.grossAssessedAmount ?? net,
      claim.excessDeducted ?? 0,
      net,
      dual ? "Yes" : "No",
      request?.requestedByName ?? "",
    ]),
  );
}

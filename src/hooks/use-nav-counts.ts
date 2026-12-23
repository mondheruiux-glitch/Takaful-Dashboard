"use client";

import { useClaims, usePayouts } from "@/hooks/use-takaful";
import { isWithHandler } from "@/lib/takaful/rules";
import type { BadgeKey } from "@/navigation/sidebar/routes";
import { useRole } from "@/stores/role/role-provider";

/** Live counts for sidebar badges. A count of 0 shows no badge. */
export function useNavCounts(): Partial<Record<BadgeKey, number>> {
  const { user } = useRole();
  const claims = useClaims();
  const payouts = usePayouts();

  return {
    myQueue: claims.filter((c) => isWithHandler(c.status) && c.assignedHandlerId === user.id).length,
    payouts: payouts.queue.length,
  };
}

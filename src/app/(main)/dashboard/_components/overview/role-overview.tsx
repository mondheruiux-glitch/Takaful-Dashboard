"use client";

import { useRole } from "@/stores/role/role-provider";

import { ClaimHandlerOverview } from "./claim-handler-overview";
import { FinanceOverview } from "./finance-overview";
import { ManagementOverview } from "./management-overview";
import { SuperAdminOverview } from "./super-admin-overview";

/** Landing page for the current demo role. */
export function RoleOverview() {
  const { role } = useRole();

  switch (role) {
    case "claim_handler":
      return <ClaimHandlerOverview />;
    case "finance":
      return <FinanceOverview />;
    case "management":
      return <ManagementOverview />;
    case "super_admin":
      return <SuperAdminOverview />;
  }
}

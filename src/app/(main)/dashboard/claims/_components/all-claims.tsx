"use client";

import Link from "next/link";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useClaims } from "@/hooks/use-takaful";
import { PERIOD_LABEL } from "@/lib/takaful/metrics";
import { useRole } from "@/stores/role/role-provider";

import { ClaimsTable } from "../../_components/claims-table";
import { PageHeader } from "../../_components/page-header";

export function AllClaims() {
  const claims = useClaims();
  const { can } = useRole();

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Claims"
        description={`Every claim across the team · ${PERIOD_LABEL}`}
        actions={
          can("manage_claim") || can("create_claim") ? (
            <Button asChild>
              <Link href="/dashboard/claims/new">
                <Plus aria-hidden="true" />
                Log a claim
              </Link>
            </Button>
          ) : null
        }
      />
      <ClaimsTable
        title="All claims"
        description="Search, filter and open any claim. Over SLA means open more than 10 days while with a handler."
        claims={claims}
        exportName="claims"
      />
    </div>
  );
}

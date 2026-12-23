"use client";

import Link from "next/link";

import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useClaims } from "@/hooks/use-takaful";
import { isWithHandler } from "@/lib/takaful/rules";
import { useRole } from "@/stores/role/role-provider";

import { ClaimsTable } from "../../_components/claims-table";
import { nextClaimToReview } from "../../_components/overview/claim-queue-item";
import { PageHeader } from "../../_components/page-header";

export function MyQueue() {
  const { role, user } = useRole();
  const claims = useClaims();
  const isHandler = role === "claim_handler";
  const open = claims.filter((c) => isWithHandler(c.status) && (!isHandler || c.assignedHandlerId === user.id));
  const next = nextClaimToReview(open);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title={isHandler ? "My queue" : "Team queue"}
        description={
          isHandler
            ? "Open claims assigned to you. The 10-day SLA counts while a claim is with you."
            : "Open claims across all handlers."
        }
        actions={
          next ? (
            <Button asChild>
              <Link href={`/dashboard/claims/${next.id}`}>
                Review next claim
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          ) : null
        }
      />
      <ClaimsTable
        title={isHandler ? "Assigned to you" : "Open claims"}
        description="Submitted, under review or awaiting information."
        claims={open}
        exportName={isHandler ? "my-queue" : "team-queue"}
        hideHandler={isHandler}
      />
    </div>
  );
}

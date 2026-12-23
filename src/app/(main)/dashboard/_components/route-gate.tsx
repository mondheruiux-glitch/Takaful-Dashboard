"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { ROLE_LABELS } from "@/lib/takaful/actors";
import { canAccessRoute, matchRoute } from "@/navigation/sidebar/routes";
import { useRole } from "@/stores/role/role-provider";

/**
 * Blocks pages the current demo role can't open. Uses the same route config as the sidebar.
 * Not security: the role is a client-side demo setting.
 */
export function RouteGate({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();
  const { role } = useRole();
  const route = matchRoute(pathname);

  if (!route || canAccessRoute(role, route)) {
    return <div data-role-content>{children}</div>;
  }

  // Both outcomes depend on the role, so both stay hidden while the saved role is still being applied.
  return (
    <Empty data-role-content className="min-h-[60vh]">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Lock aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>
          <h1>
            {ROLE_LABELS[role]} can’t open {route.title.toLowerCase()}
          </h1>
        </EmptyTitle>
        <EmptyDescription>Switch role from the menu at the top, or go back to your overview.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link href="/dashboard">Back to overview</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

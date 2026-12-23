"use client";

import { ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isStaffRole, ROLE_LABELS, STAFF_ROLES, userForRole } from "@/lib/takaful/actors";
import { useRole } from "@/stores/role/role-provider";

/** Demo-only role switcher. Switching role is not signing in. */
export function RoleSwitcher() {
  const { role, setRole } = useRole();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          data-role-content
          variant="outline"
          className="h-10 gap-1.5 md:h-8"
          aria-label={`Viewing as ${ROLE_LABELS[role]}. Change role`}
        >
          <span className="hidden text-muted-foreground sm:inline">Viewing as</span>
          <span className="font-medium">{ROLE_LABELS[role]}</span>
          <ChevronsUpDown aria-hidden="true" className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal text-muted-foreground text-xs">
          Switch role · not a sign-in
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={role} onValueChange={(value) => isStaffRole(value) && setRole(value)}>
          {STAFF_ROLES.map((r) => {
            const user = userForRole(r);
            return (
              <DropdownMenuRadioItem key={r} value={r} className="py-2">
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{ROLE_LABELS[r]}</span>
                  <span className="truncate text-muted-foreground text-xs">{user.name}</span>
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

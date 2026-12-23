"use client";

import { createContext, type ReactNode, use, useCallback, useEffect, useMemo, useState } from "react";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { actorForRole, DEFAULT_ROLE, isStaffRole, type StaffRole, userForRole } from "@/lib/takaful/actors";
import type { Permission } from "@/lib/takaful/permissions";
import type { Actor } from "@/lib/takaful/rules";
import type { DemoUser } from "@/lib/takaful/types";

import { ROLE_COOKIE, ROLE_PENDING_ATTR, ROLE_QUERY_PARAM, ROLE_STORAGE_KEY } from "./role-keys";

interface RoleContextValue {
  readonly role: StaffRole;
  readonly user: DemoUser;
  readonly actor: Actor;
  /** False until the browser's saved role has been checked. */
  readonly resolved: boolean;
  readonly setRole: (role: StaffRole) => void;
  readonly can: (permission: Permission) => boolean;
}

const RoleContext = createContext<RoleContextValue | null>(null);

function readSavedRole(): StaffRole | null {
  try {
    const saved = window.localStorage.getItem(ROLE_STORAGE_KEY);
    return isStaffRole(saved) ? saved : null;
  } catch {
    return null;
  }
}

function persistRole(role: StaffRole) {
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // The cookie below still carries the choice for this browser.
  }
  // biome-ignore lint/suspicious/noDocumentCookie: matches the template's client cookie helper.
  document.cookie = `${ROLE_COOKIE}=${role}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
}

export function RoleProvider({
  initialRole,
  children,
}: {
  readonly initialRole: StaffRole;
  readonly children: ReactNode;
}) {
  const [role, setRoleState] = useState<StaffRole>(initialRole);
  const [resolved, setResolved] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Resolve once: ?role= wins, then the saved role, then the default.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on mount; later ?role= changes are handled below.
  useEffect(() => {
    const fromUrl = searchParams.get(ROLE_QUERY_PARAM);
    const next = isStaffRole(fromUrl) ? fromUrl : (readSavedRole() ?? DEFAULT_ROLE);
    setRoleState(next);
    persistRole(next);
    setResolved(true);
    document.documentElement.removeAttribute(ROLE_PENDING_ATTR);
  }, []);

  // A ?role= link opened inside the app: apply it, then drop it from the URL.
  useEffect(() => {
    const fromUrl = searchParams.get(ROLE_QUERY_PARAM);
    if (!resolved || fromUrl === null) return;
    if (isStaffRole(fromUrl)) {
      setRoleState(fromUrl);
      persistRole(fromUrl);
    }
    const params = new URLSearchParams(searchParams.toString());
    params.delete(ROLE_QUERY_PARAM);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [resolved, searchParams, pathname, router]);

  // Another tab switched role.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === ROLE_STORAGE_KEY && isStaffRole(e.newValue)) setRoleState(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setRole = useCallback((next: StaffRole) => {
    setRoleState(next);
    persistRole(next);
  }, []);

  const value = useMemo<RoleContextValue>(() => {
    const actor = actorForRole(role);
    return {
      role,
      user: userForRole(role),
      actor,
      resolved,
      setRole,
      can: (permission) => actor.permissions.includes(permission),
    };
  }, [role, resolved, setRole]);

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleContextValue {
  const value = use(RoleContext);
  if (!value) throw new Error("useRole must be used inside RoleProvider");
  return value;
}

/** Permission checks for the current demo role. Replaces the original app's usePermission. */
export function usePermission() {
  const { can, role } = useRole();
  return { can, canAny: (...permissions: Permission[]) => permissions.some(can), role };
}

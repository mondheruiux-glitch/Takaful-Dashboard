import { DEMO_USERS } from "./mock-data";
import { ROLE_PERMISSIONS } from "./permissions";
import type { Actor } from "./rules";
import type { DemoUser, UserRole } from "./types";

/** The four staff roles this dashboard serves, in switcher order. */
export const STAFF_ROLES = ["claim_handler", "finance", "management", "super_admin"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const DEFAULT_ROLE: StaffRole = "claim_handler";

export const ROLE_LABELS: Record<StaffRole, string> = {
  claim_handler: "Claims Handler",
  finance: "Finance",
  management: "Management",
  super_admin: "Super Admin",
};

export function isStaffRole(value: unknown): value is StaffRole {
  return typeof value === "string" && (STAFF_ROLES as readonly string[]).includes(value);
}

export function userForRole(role: StaffRole): DemoUser {
  const user = DEMO_USERS[role];
  if (!user) throw new Error(`No user for role ${role}`);
  return user;
}

export function actorForRole(role: StaffRole | UserRole): Actor {
  const user = DEMO_USERS[role];
  if (!user) throw new Error(`No user for role ${role}`);
  return { id: user.id, name: user.name, role: user.role, permissions: ROLE_PERMISSIONS[user.role] };
}

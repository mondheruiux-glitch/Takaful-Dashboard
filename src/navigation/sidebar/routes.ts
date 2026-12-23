/**
 * One config for staff routes: who can open each page, how it appears in each role's sidebar,
 * and whether it is built yet. The sidebar, ⌘K search and RouteGate all read from here.
 */

import {
  ArrowLeftRight,
  Banknote,
  Bell,
  ClipboardList,
  CreditCard,
  FileText,
  Folder,
  HelpCircle,
  LayoutDashboard,
  type LucideIcon,
  PieChart,
  Settings,
  Shield,
  ShieldAlert,
  UserCog,
  Users,
} from "lucide-react";

import { STAFF_ROLES, type StaffRole } from "@/lib/takaful/actors";

export type NavGroupLabel = "Work" | "Fund" | "Records" | "Admin";

/** Live counts that can appear as sidebar badges. */
export type BadgeKey = "myQueue" | "payouts" | "notifications" | "support";

export interface StaffRoute {
  readonly id: string;
  readonly title: string;
  /** Exact path, or a pattern with one `[param]` segment. */
  readonly path: string;
  readonly icon?: LucideIcon;
  readonly group: NavGroupLabel;
  readonly roles: readonly StaffRole[];
  /** Pages are linked from navigation and search only once built. */
  readonly built: boolean;
  readonly badge?: BadgeKey;
}

const ALL = STAFF_ROLES;

export const STAFF_ROUTES = [
  {
    id: "overview",
    title: "Overview",
    path: "/dashboard",
    icon: LayoutDashboard,
    group: "Work",
    roles: ALL,
    built: true,
  },
  {
    id: "queue",
    title: "My queue",
    path: "/dashboard/queue",
    icon: ClipboardList,
    group: "Work",
    roles: ["claim_handler", "management", "super_admin"],
    built: true,
    badge: "myQueue",
  },
  { id: "claims", title: "Claims", path: "/dashboard/claims", icon: FileText, group: "Work", roles: ALL, built: true },
  {
    id: "claim-new",
    title: "New claim",
    path: "/dashboard/claims/new",
    group: "Work",
    roles: ["claim_handler", "super_admin"],
    built: true,
  },
  { id: "claim-detail", title: "Claim", path: "/dashboard/claims/[id]", group: "Work", roles: ALL, built: true },
  {
    id: "claims-payments",
    title: "Claim payments",
    path: "/dashboard/claims-payments",
    icon: Banknote,
    group: "Work",
    roles: ["finance", "management", "super_admin"],
    built: true,
    badge: "payouts",
  },
  {
    id: "support",
    title: "Support",
    path: "/dashboard/support",
    icon: HelpCircle,
    group: "Work",
    roles: ALL,
    built: true,
    badge: "support",
  },
  {
    id: "notifications",
    title: "Notifications",
    path: "/dashboard/notifications",
    icon: Bell,
    group: "Work",
    roles: ALL,
    built: true,
    badge: "notifications",
  },
  {
    id: "pool",
    title: "Takaful pool",
    path: "/dashboard/pool",
    icon: PieChart,
    group: "Fund",
    roles: ["finance", "management", "super_admin"],
    built: true,
  },
  {
    id: "contributions",
    title: "Contributions",
    path: "/dashboard/contributions",
    icon: CreditCard,
    group: "Fund",
    roles: ["finance", "management", "super_admin"],
    built: true,
  },
  {
    id: "transactions",
    title: "Transactions",
    path: "/dashboard/transactions",
    icon: ArrowLeftRight,
    group: "Fund",
    roles: ["finance", "management", "super_admin"],
    built: true,
  },
  {
    id: "risk",
    title: "Risk",
    path: "/dashboard/risk",
    icon: ShieldAlert,
    group: "Fund",
    roles: ["management", "super_admin"],
    built: true,
  },
  {
    id: "participants",
    title: "Participants",
    path: "/dashboard/participants",
    icon: Users,
    group: "Records",
    roles: ALL,
    built: true,
  },
  {
    id: "participant-detail",
    title: "Participant",
    path: "/dashboard/participants/[id]",
    group: "Records",
    roles: ALL,
    built: true,
  },
  {
    id: "certificates",
    title: "Certificates",
    path: "/dashboard/certificates",
    icon: Shield,
    group: "Records",
    roles: ALL,
    built: true,
  },
  {
    id: "certificate-new",
    title: "New certificate",
    path: "/dashboard/certificates/new",
    group: "Records",
    roles: ["management", "super_admin"],
    built: true,
  },
  {
    id: "certificate-detail",
    title: "Certificate",
    path: "/dashboard/certificates/[id]",
    group: "Records",
    roles: ALL,
    built: true,
  },
  {
    id: "documents",
    title: "Documents",
    path: "/dashboard/documents",
    icon: Folder,
    group: "Records",
    roles: ["claim_handler", "finance", "super_admin"],
    built: true,
  },
  {
    id: "staff",
    title: "Staff and roles",
    path: "/dashboard/staff",
    icon: UserCog,
    group: "Admin",
    roles: ["super_admin"],
    built: true,
  },
  {
    id: "settings",
    title: "Settings",
    path: "/dashboard/settings",
    icon: Settings,
    group: "Admin",
    roles: ALL,
    built: true,
  },
] as const satisfies readonly StaffRoute[];

export type RouteId = (typeof STAFF_ROUTES)[number]["id"];

/**
 * Sidebar items per role, in order, with role-specific labels.
 * Matches each role's original navigation; detail and "new" pages are reached from their lists.
 */
export const ROLE_NAV: Record<StaffRole, readonly { id: RouteId; title?: string }[]> = {
  claim_handler: [
    { id: "overview" },
    { id: "queue" },
    { id: "claims", title: "All claims" },
    { id: "support", title: "Support tickets" },
    { id: "notifications" },
    { id: "participants" },
    { id: "documents" },
    { id: "settings" },
  ],
  finance: [
    { id: "overview" },
    { id: "claims-payments" },
    { id: "support", title: "Support tickets" },
    { id: "pool" },
    { id: "contributions" },
    { id: "transactions" },
    { id: "participants" },
    { id: "documents" },
    { id: "settings" },
  ],
  management: [
    { id: "overview" },
    { id: "claims" },
    { id: "support", title: "Support desk" },
    { id: "pool" },
    { id: "risk" },
    { id: "participants" },
    { id: "settings" },
  ],
  super_admin: [
    { id: "overview" },
    { id: "claims" },
    { id: "pool" },
    { id: "contributions" },
    { id: "risk", title: "Risk and solvency" },
    { id: "transactions", title: "Audit ledger" },
    { id: "participants" },
    { id: "certificates" },
    { id: "staff" },
    { id: "settings" },
  ],
};

const GROUP_ORDER: readonly NavGroupLabel[] = ["Work", "Fund", "Records", "Admin"];

export function routeById(id: RouteId): StaffRoute {
  const route = STAFF_ROUTES.find((r) => r.id === id);
  if (!route) throw new Error(`Unknown route ${id}`);
  return route;
}

function patternMatches(pattern: string, pathname: string) {
  const a = pattern.split("/");
  const b = pathname.replace(/\/+$/, "").split("/");
  if (a.length !== b.length) return false;
  return a.every((seg, i) => (seg.startsWith("[") && seg.endsWith("]") ? Boolean(b[i]) : seg === b[i]));
}

/** The route for a pathname. Exact paths win over `[param]` patterns (so /claims/new isn't a claim ID). */
export function matchRoute(pathname: string): StaffRoute | undefined {
  const clean = pathname.replace(/\/+$/, "") || "/";
  const routes: readonly StaffRoute[] = STAFF_ROUTES;
  return (
    routes.find((r) => r.path === clean) ?? routes.find((r) => r.path.includes("[") && patternMatches(r.path, clean))
  );
}

export function canAccessRoute(role: StaffRole, route: StaffRoute): boolean {
  return route.roles.includes(role);
}

export interface RoleNavItem {
  readonly id: RouteId;
  readonly title: string;
  readonly url: string;
  readonly icon?: LucideIcon;
  readonly badge?: BadgeKey;
}

export interface RoleNavGroup {
  readonly label: NavGroupLabel;
  readonly items: readonly RoleNavItem[];
}

/** Grouped sidebar for a role. Unbuilt and inaccessible pages are left out. */
export function navForRole(role: StaffRole): RoleNavGroup[] {
  const items = ROLE_NAV[role]
    .map(({ id, title }) => ({ route: routeById(id), title }))
    .filter(({ route }) => route.built && canAccessRoute(role, route));
  return GROUP_ORDER.map((label) => ({
    label,
    items: items
      .filter(({ route }) => route.group === label)
      .map(({ route, title }) => ({
        id: route.id as RouteId,
        title: title ?? route.title,
        url: route.path,
        icon: route.icon,
        badge: route.badge,
      })),
  })).filter((g) => g.items.length > 0);
}

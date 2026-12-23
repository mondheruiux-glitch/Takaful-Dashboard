/**
 * Records and admin data: certificates, participant standing, staff, support tickets, notification state,
 * settings, and the demo reset. Same rules as the other stores: reads never write; writes throw on failure.
 */

import { CERTIFICATES_SYNC_EVENT, CUSTOM_CERTS_STORAGE_KEY } from "./certificate-utils";
import { CERTIFICATES, PARTICIPANTS, STAFF_MEMBERS } from "./mock-data";
import { PARTICIPANT_ACTIONS_EVENT, PARTICIPANT_ACTIONS_KEY, parseParticipantActions } from "./participant-store";
import type { Actor } from "./rules";
import {
  createSyncedSource,
  isArray,
  isRecord,
  isStringArray,
  parseJSON,
  readRaw,
  removeKey,
  writeJSON,
} from "./storage";
import { filterTicketsForRole, routeTicket } from "./ticket-routing";
import { INITIAL_SUPPORT_TICKETS } from "./ticket-store";
import type {
  Certificate,
  Participant,
  StaffMember,
  SupportTicket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "./types";

type Result<T = undefined> = { ok: true; value: T } | { ok: false; reason: string };
const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const no = (reason: string): Result<never> => ({ ok: false, reason });
const has = (a: Actor, p: Actor["permissions"][number]) => a.permissions.includes(p);
const nowISO = () => new Date().toISOString();
const ukDate = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/* ─── Certificates ───────────────────────────────────────────────────────── */

const isCertList = (v: unknown): v is Certificate[] =>
  isArray(v) && v.every((c) => isRecord(c) && typeof c.id === "string");

export const parseCustomCertificates = (raw: string | null) => parseJSON(raw, isCertList, []);

export const certificatesSource = createSyncedSource({
  keys: [CUSTOM_CERTS_STORAGE_KEY],
  events: [CERTIFICATES_SYNC_EVENT],
  build: ([raw]) => [...parseCustomCertificates(raw), ...CERTIFICATES],
});

export interface NewCertificateInput {
  readonly participantName: string;
  readonly email: string;
  readonly phone: string;
  readonly propertyAddress: string;
  readonly propertyType: Certificate["propertyType"];
  readonly coverType: Certificate["coverType"];
  readonly buildingsLimit: number;
  readonly contentsLimit: number;
  readonly voluntaryExcess: number;
  readonly monthlyContribution: number;
  readonly startDate: string;
}

function nextId(prefix: string, ids: readonly string[], start: number, pad = 4) {
  const max = ids.reduce((m, id) => {
    const n = Number(id.match(/(\d+)$/)?.[1]);
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, start);
  return `${prefix}${String(max + 1).padStart(pad, "0")}`;
}

/** Create a member and their certificate. Saves the certificate in the original custom-certificates format. */
export function createCertificate(actor: Actor, input: NewCertificateInput): Result<string> {
  if (!has(actor, "add_participant")) return no("Your role can't add members.");
  if (!input.participantName.trim() || !input.propertyAddress.trim()) return no("Enter the member’s name and address.");
  if (!/^\S+@\S+\.\S+$/.test(input.email)) return no("Enter a valid email address.");
  if (input.coverType !== "Contents" && !(input.buildingsLimit > 0)) return no("Enter a buildings limit.");
  if (input.coverType !== "Buildings" && !(input.contentsLimit > 0)) return no("Enter a contents limit.");
  if (!(input.monthlyContribution > 0)) return no("Enter the monthly contribution.");
  if (!input.startDate) return no("Choose a start date.");

  const custom = parseCustomCertificates(readRaw(CUSTOM_CERTS_STORAGE_KEY));
  const actions = parseParticipantActions(readRaw(PARTICIPANT_ACTIONS_KEY));
  const allCerts = [...custom, ...CERTIFICATES];
  const certId = nextId(
    "TK-2024-",
    allCerts.map((c) => c.id),
    112,
  );
  const participantId = nextId(
    "P-",
    [...PARTICIPANTS, ...actions.created].map((p) => p.id),
    112,
  );
  const start = new Date(input.startDate);
  const renewal = new Date(start);
  renewal.setFullYear(start.getFullYear() + 1);
  const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const name = input.participantName.trim();

  const participant: Participant = {
    id: participantId,
    name,
    initials: name
      .split(/\s+/)
      .map((p) => p[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    address: input.propertyAddress.trim(),
    memberSince: fmt(start),
    status: "Active",
    riskRating: "Low",
    accountStatus: "Active",
    flagCount: 0,
    totalClaims: 0,
    totalClaimValue: 0,
    notes: `Added by ${actor.name}.`,
  };
  const certificate: Certificate = {
    id: certId,
    participantId,
    participantName: name,
    propertyAddress: input.propertyAddress.trim(),
    propertyType: input.propertyType,
    coverType: input.coverType,
    buildingsLimit: input.coverType === "Contents" ? 0 : input.buildingsLimit,
    contentsLimit: input.coverType === "Buildings" ? 0 : input.contentsLimit,
    monthlyContribution: input.monthlyContribution,
    startDate: fmt(start),
    renewalDate: fmt(renewal),
    status: start > new Date() ? "Pending" : "Active",
    coveredRisks: ["Storm", "Fire", "Flood", "Escape of Water", "Theft", "Subsidence"],
    compulsoryExcess: 300,
    voluntaryExcess: input.voluntaryExcess,
    tabarruPercentage: 85,
    wakalahPercentage: 15,
    paymentFrequency: "Monthly",
    paymentMethod: "Direct Debit",
    policyWordingVersion: "v3.2 (UK Shariah Home Protection)",
  };

  writeJSON(CUSTOM_CERTS_STORAGE_KEY, [certificate, ...custom], { name: CERTIFICATES_SYNC_EVENT });
  writeJSON(
    PARTICIPANT_ACTIONS_KEY,
    { ...actions, created: [participant, ...actions.created] },
    { name: PARTICIPANT_ACTIONS_EVENT },
  );
  return ok(certId);
}

/* ─── Participant account standing ───────────────────────────────────────── */

export const ACCOUNT_STATUSES = [
  "Active",
  "Warning Issued",
  "Under Investigation",
  "Frozen",
  "Suspended",
  "Banned",
] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

/** Direct change to a participant's account standing (Management). Reason required. */
export function setAccountStanding(actor: Actor, participantId: string, status: AccountStatus, reason: string): Result {
  if (!has(actor, "manage_participant_account")) return no("Your role can't change account standing.");
  if (!reason.trim()) return no("Give a reason.");
  const actions = parseParticipantActions(readRaw(PARTICIPANT_ACTIONS_KEY));
  const exists = [...PARTICIPANTS, ...actions.created].some((p) => p.id === participantId);
  if (!exists) return no("Participant not found.");
  writeJSON(
    PARTICIPANT_ACTIONS_KEY,
    {
      ...actions,
      actions: {
        ...actions.actions,
        [participantId]: { accountStatus: status, reason: reason.trim(), at: nowISO(), byName: actor.name },
      },
    },
    { name: PARTICIPANT_ACTIONS_EVENT },
  );
  return ok(undefined);
}

/* ─── Staff ──────────────────────────────────────────────────────────────── */

export const STAFF_KEY = "takaful_staff_v1";
export const STAFF_EVENT = "takaful_staff_sync";

interface StaffState {
  readonly created: StaffMember[];
  readonly status: Record<string, StaffMember["status"]>;
}

const isStaffState = (v: unknown): v is StaffState => isRecord(v) && Array.isArray(v.created) && isRecord(v.status);
const parseStaff = (raw: string | null) => parseJSON<StaffState>(raw, isStaffState, { created: [], status: {} });

export const staffSource = createSyncedSource({
  keys: [STAFF_KEY],
  events: [STAFF_EVENT],
  build: ([raw]) => {
    const state = parseStaff(raw);
    return [...state.created, ...STAFF_MEMBERS].map((s) => ({ ...s, status: state.status[s.id] ?? s.status }));
  },
});

export interface NewStaffInput {
  readonly name: string;
  readonly email: string;
  readonly role: StaffMember["role"];
  readonly title: string;
  readonly department: string;
  readonly dailyApprovalLimit: number;
}

export function addStaff(actor: Actor, input: NewStaffInput): Result<string> {
  if (!has(actor, "manage_staff")) return no("Your role can't add staff.");
  if (!input.name.trim()) return no("Enter a name.");
  if (!/^\S+@\S+\.\S+$/.test(input.email)) return no("Enter a valid work email.");
  if (!input.title.trim()) return no("Enter a job title.");
  if (!(input.dailyApprovalLimit >= 0)) return no("Enter an approval limit of £0 or more.");
  const state = parseStaff(readRaw(STAFF_KEY));
  const all = [...state.created, ...STAFF_MEMBERS];
  if (all.some((s) => s.email.toLowerCase() === input.email.trim().toLowerCase()))
    return no("Someone already uses that email.");
  const id = nextId(
    "STF-",
    all.map((s) => s.id),
    0,
    3,
  );
  const name = input.name.trim();
  const member: StaffMember = {
    id,
    name,
    initials: name
      .split(/\s+/)
      .map((p) => p[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase(),
    email: input.email.trim(),
    role: input.role,
    title: input.title.trim(),
    department: input.department.trim() || "—",
    status: "Active",
    joinedDate: ukDate(),
    gender: "male",
    dailyApprovalLimit: input.dailyApprovalLimit,
  };
  writeJSON(STAFF_KEY, { ...state, created: [member, ...state.created] }, { name: STAFF_EVENT });
  return ok(id);
}

export function setStaffStatus(actor: Actor, staffId: string, status: StaffMember["status"]): Result {
  if (!has(actor, "manage_staff")) return no("Your role can't change staff access.");
  const state = parseStaff(readRaw(STAFF_KEY));
  if (![...state.created, ...STAFF_MEMBERS].some((s) => s.id === staffId)) return no("Staff member not found.");
  writeJSON(STAFF_KEY, { ...state, status: { ...state.status, [staffId]: status } }, { name: STAFF_EVENT });
  return ok(undefined);
}

/* ─── Support tickets (original key and format) ──────────────────────────── */

export const TICKETS_KEY = "takaful_support_tickets_v1";
export const TICKETS_EVENT = "takaful_tickets_sync";

const isTicketList = (v: unknown): v is SupportTicket[] =>
  isArray(v) && v.length > 0 && v.every((t) => isRecord(t) && typeof t.id === "string" && Array.isArray(t.messages));
const parseTickets = (raw: string | null) => parseJSON(raw, isTicketList, INITIAL_SUPPORT_TICKETS);

export const ticketsSource = createSyncedSource({
  keys: [TICKETS_KEY],
  events: [TICKETS_EVENT],
  build: ([raw]) => parseTickets(raw),
});

export function ticketsForRole(tickets: SupportTicket[], role: UserRole) {
  return filterTicketsForRole(tickets, role);
}

function saveTickets(tickets: SupportTicket[]) {
  writeJSON(TICKETS_KEY, tickets, { name: TICKETS_EVENT });
}

function inbox(actor: Actor, ticketId: string): SupportTicket | string {
  const ticket = parseTickets(readRaw(TICKETS_KEY)).find((t) => t.id === ticketId);
  if (!ticket) return "Ticket not found.";
  if (!filterTicketsForRole([ticket], actor.role).length) return "This ticket isn’t in your inbox.";
  return ticket;
}

export function replyToTicket(actor: Actor, ticketId: string, text: string, attachments: string[]): Result {
  const ticket = inbox(actor, ticketId);
  if (typeof ticket === "string") return no(ticket);
  if (!text.trim()) return no("Write a reply.");
  const tickets = parseTickets(readRaw(TICKETS_KEY));
  saveTickets(
    tickets.map((t) =>
      t.id === ticketId
        ? {
            ...t,
            status: t.status === "Open" ? "In Progress" : t.status,
            lastUpdated: nowISO(),
            messages: [
              ...t.messages,
              {
                id: `tm-${Date.now()}`,
                senderName: actor.name,
                senderRole: "Staff",
                senderUserId: actor.id,
                text: text.trim(),
                timestamp: nowISO(),
                isStaff: true,
                attachments: attachments.length ? attachments : undefined,
              },
            ],
          }
        : t,
    ),
  );
  return ok(undefined);
}

export function setTicketStatus(actor: Actor, ticketId: string, status: TicketStatus): Result {
  const ticket = inbox(actor, ticketId);
  if (typeof ticket === "string") return no(ticket);
  const tickets = parseTickets(readRaw(TICKETS_KEY));
  saveTickets(tickets.map((t) => (t.id === ticketId ? { ...t, status, lastUpdated: nowISO() } : t)));
  return ok(undefined);
}

export interface NewTicketInput {
  readonly participantId: string;
  readonly subject: string;
  readonly category: TicketCategory;
  readonly priority: TicketPriority;
  readonly message: string;
}

/** Staff log a ticket on a participant's behalf (e.g. from a phone call). Routed by category. */
export function createTicket(
  actor: Actor,
  input: NewTicketInput,
  participants: readonly Participant[],
): Result<string> {
  const participant = participants.find((p) => p.id === input.participantId);
  if (!participant) return no("Choose a participant.");
  if (!input.subject.trim()) return no("Enter a subject.");
  if (!input.message.trim()) return no("Describe the request.");
  const tickets = parseTickets(readRaw(TICKETS_KEY));
  const routing = routeTicket(input.category);
  const id = nextId(
    "TICK-2024-",
    tickets.map((t) => t.id),
    100,
    3,
  );
  const ticket: SupportTicket = {
    id,
    participantId: participant.id,
    participantName: participant.name,
    participantEmail: participant.email,
    subject: input.subject.trim(),
    category: input.category,
    priority: input.priority,
    status: "Open",
    routedToRole: routing.routedToRole,
    assignedToId: routing.defaultAssigneeId,
    assignedTo: routing.defaultAssignee,
    slaHours: routing.slaHours,
    createdAt: nowISO(),
    lastUpdated: nowISO(),
    messages: [
      {
        id: `tm-${Date.now()}`,
        senderName: actor.name,
        senderRole: "Staff (logged on behalf)",
        senderUserId: actor.id,
        text: input.message.trim(),
        timestamp: nowISO(),
        isStaff: true,
      },
    ],
  };
  saveTickets([ticket, ...tickets]);
  return ok(id);
}

/* ─── Notification state (shared by the bell and the Notifications page) ── */

export const NOTIFICATIONS_KEY = "takaful_notifications_state_v1";
export const NOTIFICATIONS_EVENT = "takaful_notifications_sync";

interface NotificationState {
  readonly read: string[];
  readonly dismissed: string[];
}

const isNotificationState = (v: unknown): v is NotificationState =>
  isRecord(v) && isStringArray(v.read) && isStringArray(v.dismissed);
const parseNotifications = (raw: string | null) =>
  parseJSON<NotificationState>(raw, isNotificationState, { read: [], dismissed: [] });

export const notificationStateSource = createSyncedSource({
  keys: [NOTIFICATIONS_KEY],
  events: [NOTIFICATIONS_EVENT],
  build: ([raw]) => parseNotifications(raw),
});

export function markNotificationsRead(ids: readonly string[]) {
  const state = parseNotifications(readRaw(NOTIFICATIONS_KEY));
  writeJSON(
    NOTIFICATIONS_KEY,
    { ...state, read: [...new Set([...state.read, ...ids])] },
    { name: NOTIFICATIONS_EVENT },
  );
  return ok(undefined);
}

export function dismissNotification(id: string) {
  const state = parseNotifications(readRaw(NOTIFICATIONS_KEY));
  writeJSON(
    NOTIFICATIONS_KEY,
    { read: [...new Set([...state.read, id])], dismissed: [...new Set([...state.dismissed, id])] },
    { name: NOTIFICATIONS_EVENT },
  );
  return ok(undefined);
}

/* ─── Settings ───────────────────────────────────────────────────────────── */

export const SETTINGS_KEY = "takaful_settings_v1";
export const SETTINGS_EVENT = "takaful_settings_sync";

export interface Organisation {
  readonly name: string;
  readonly fcaReference: string;
  readonly shariahBoardReference: string;
  readonly headOffice: string;
  readonly supportEmail: string;
}

export interface SettingsState {
  readonly profiles: Record<string, { readonly phone: string; readonly jobTitle: string }>;
  readonly preferences: Record<string, Record<string, boolean>>;
  readonly organisation?: Organisation;
}

export const DEFAULT_ORGANISATION: Organisation = {
  name: "Takaful UK Home Protection",
  fcaReference: "Not set",
  shariahBoardReference: "Not set",
  headOffice: "Not set",
  supportEmail: "support@takaful.example",
};

const isSettings = (v: unknown): v is SettingsState => isRecord(v) && isRecord(v.profiles) && isRecord(v.preferences);
const parseSettings = (raw: string | null) =>
  parseJSON<SettingsState>(raw, isSettings, { profiles: {}, preferences: {} });

export const settingsSource = createSyncedSource({
  keys: [SETTINGS_KEY],
  events: [SETTINGS_EVENT],
  build: ([raw]) => parseSettings(raw),
});

function saveSettings(next: SettingsState) {
  writeJSON(SETTINGS_KEY, next, { name: SETTINGS_EVENT });
}

export function saveProfile(actor: Actor, profile: { phone: string; jobTitle: string }): Result {
  if (!profile.jobTitle.trim()) return no("Enter a job title.");
  const state = parseSettings(readRaw(SETTINGS_KEY));
  saveSettings({
    ...state,
    profiles: { ...state.profiles, [actor.id]: { phone: profile.phone.trim(), jobTitle: profile.jobTitle.trim() } },
  });
  return ok(undefined);
}

export function savePreferences(actor: Actor, prefs: Record<string, boolean>): Result {
  const state = parseSettings(readRaw(SETTINGS_KEY));
  saveSettings({ ...state, preferences: { ...state.preferences, [actor.id]: prefs } });
  return ok(undefined);
}

export function saveOrganisation(actor: Actor, org: Organisation): Result {
  if (!has(actor, "system_override")) return no("Only a Super Admin can change organisation details.");
  if (!org.name.trim()) return no("Enter the organisation name.");
  if (!/^\S+@\S+\.\S+$/.test(org.supportEmail)) return no("Enter a valid support email.");
  const state = parseSettings(readRaw(SETTINGS_KEY));
  saveSettings({ ...state, organisation: org });
  return ok(undefined);
}

/* ─── Demo reset ─────────────────────────────────────────────────────────── */

/** Keys this demo writes. Role and theme are kept so the person stays where they are. */
export const DEMO_DATA_KEYS = [
  "takaful_claim_updates_v1",
  "takaful_released_claim_ids",
  "takaful_payout_requests_v1",
  "takaful_payout_audit_v1",
  "takaful_dd_actions_v1",
  "takaful_reconciled_tx_ids",
  "takaful_management_reports_v3",
  "takaful_participant_actions_v1",
  "takaful_custom_certificates_v1",
  "takaful_surplus_distribution_v1",
  STAFF_KEY,
  TICKETS_KEY,
  NOTIFICATIONS_KEY,
  SETTINGS_KEY,
] as const;

const SYNC_EVENTS = [
  "takaful_claim_updates_sync",
  "takaful_payout_sync",
  "takaful_dd_actions_sync",
  "takaful_reconciliation_sync",
  "takaful_reports_sync",
  PARTICIPANT_ACTIONS_EVENT,
  CERTIFICATES_SYNC_EVENT,
  "takaful_surplus_sync",
  STAFF_EVENT,
  TICKETS_EVENT,
  NOTIFICATIONS_EVENT,
  SETTINGS_EVENT,
];

/** Clear everything recorded in this browser and go back to the seeded demo data. */
export function resetDemoData(): Result<number> {
  let cleared = 0;
  for (const key of DEMO_DATA_KEYS) {
    if (readRaw(key) !== null) cleared += 1;
    removeKey(key);
  }
  for (const name of SYNC_EVENTS) window.dispatchEvent(new CustomEvent(name));
  return ok(cleared);
}

"use client";

import { useId, useState } from "react";

import { Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useParticipants, useTickets } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { createTicket, ticketsForRole } from "@/lib/takaful/records-store";
import { CATEGORY_ROUTING, INBOX_LABELS } from "@/lib/takaful/ticket-routing";
import type { TicketCategory, TicketPriority } from "@/lib/takaful/types";
import { useRole } from "@/stores/role/role-provider";

import { PageHeader } from "../../_components/page-header";
import { StatusBadge } from "../../_components/status-badge";
import { ActionSheet } from "../../claims/[id]/_components/action-sheet";
import { SlaBadge, TicketSheet } from "./ticket-sheet";

const URL_DEFAULTS = { q: "", status: "active", open: "" };
const CATEGORIES = Object.keys(CATEGORY_ROUTING) as TicketCategory[];
const PRIORITIES: readonly TicketPriority[] = ["Low", "Medium", "High", "Critical"];
const ROLE_NAME = {
  claim_handler: "Claims",
  finance: "Finance",
  management: "Management",
  super_admin: "Super Admin",
  participant: "Participant",
} as const;

function LogTicketSheet({ onOpenChange }: { readonly onOpenChange: (o: boolean) => void }) {
  const { actor } = useRole();
  const participants = useParticipants();
  const { run, pending, error, clearError } = useAction();
  const [form, setForm] = useState({
    participantId: "",
    subject: "",
    category: "Claim Inquiry" as TicketCategory,
    priority: "Medium" as TicketPriority,
    message: "",
  });
  const ids = { p: useId(), s: useId(), c: useId(), pr: useId(), m: useId() };
  const update = (patch: Partial<typeof form>) => {
    clearError();
    setForm((f) => ({ ...f, ...patch }));
  };
  const routing = CATEGORY_ROUTING[form.category];

  return (
    <ActionSheet
      open
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) clearError();
      }}
      title="Log a ticket"
      description="For a request made by phone or email. It’s routed to the right team by category."
      submitLabel="Log ticket"
      pending={pending}
      error={error}
      onSubmit={() =>
        run(
          () => createTicket(actor, form, participants),
          (r) => `Ticket ${r.value ?? ""} logged.`,
        )
      }
    >
      <Field>
        <FieldLabel htmlFor={ids.p}>Participant</FieldLabel>
        <Select value={form.participantId} onValueChange={(v) => update({ participantId: v })}>
          <SelectTrigger id={ids.p} className="w-full">
            <SelectValue placeholder="Choose a participant" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {participants.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name} · {p.id}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor={ids.s}>Subject</FieldLabel>
        <Input id={ids.s} value={form.subject} onChange={(e) => update({ subject: e.target.value })} />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={ids.c}>Category</FieldLabel>
          <Select value={form.category} onValueChange={(v) => update({ category: v as TicketCategory })}>
            <SelectTrigger id={ids.c} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Goes to {ROLE_NAME[routing.routedToRole]} · reply within {routing.slaHours}h
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={ids.pr}>Priority</FieldLabel>
          <Select value={form.priority} onValueChange={(v) => update({ priority: v as TicketPriority })}>
            <SelectTrigger id={ids.pr} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={ids.m}>What they need</FieldLabel>
        <Textarea id={ids.m} rows={5} value={form.message} onChange={(e) => update({ message: e.target.value })} />
      </Field>
    </ActionSheet>
  );
}

export function SupportView() {
  const { role } = useRole();
  const all = useTickets();
  const inbox = ticketsForRole(all, role);
  const { values, set } = useUrlState(URL_DEFAULTS);
  const [logging, setLogging] = useState(false);
  const needle = values.q.trim().toLowerCase();

  const byStatus = {
    active: inbox.filter((t) => t.status === "Open" || t.status === "In Progress"),
    open: inbox.filter((t) => t.status === "Open"),
    resolved: inbox.filter((t) => t.status === "Resolved" || t.status === "Closed"),
    all: inbox,
  } as const;
  const tab = (Object.keys(byStatus) as (keyof typeof byStatus)[]).includes(values.status as keyof typeof byStatus)
    ? (values.status as keyof typeof byStatus)
    : "active";
  const rows = byStatus[tab].filter(
    (t) => !needle || `${t.id} ${t.subject} ${t.participantName}`.toLowerCase().includes(needle),
  );
  const open = all.find((t) => t.id === values.open);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Support"
        description={INBOX_LABELS[role]}
        actions={
          <Button onClick={() => setLogging(true)}>
            <Plus aria-hidden="true" />
            Log a ticket
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={(status) => set({ status })} className="gap-4 md:gap-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <TabsList>
            <TabsTrigger value="active">
              Active <span className="text-muted-foreground tabular-nums">{byStatus.active.length}</span>
            </TabsTrigger>
            <TabsTrigger value="open">
              Needs reply <span className="text-muted-foreground tabular-nums">{byStatus.open.length}</span>
            </TabsTrigger>
            <TabsTrigger value="resolved">
              Resolved <span className="text-muted-foreground tabular-nums">{byStatus.resolved.length}</span>
            </TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>
          <InputGroup className="md:max-w-xs">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search tickets"
              placeholder="ID, subject or name"
              value={values.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </InputGroup>
        </div>

        <TabsContent
          value={tab}
          className="rounded-xl focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
        >
          <Card className="gap-0 pb-0">
            <CardHeader className="border-b">
              <CardTitle role="heading" aria-level={2} className="font-semibold">
                Tickets
              </CardTitle>
              <CardDescription>Open a ticket to read the conversation, reply or change its status.</CardDescription>
            </CardHeader>
            {rows.length === 0 ? (
              <p className="px-4 py-10 text-center text-muted-foreground text-sm">No tickets here.</p>
            ) : (
              <ul className="divide-y">
                {rows.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => set({ open: t.id })}
                      className="flex w-full flex-col gap-2 px-4 py-3 text-left hover:bg-muted/50 focus-visible:bg-muted sm:flex-row sm:items-center"
                    >
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate font-medium">{t.subject}</span>
                        <span className="text-muted-foreground text-xs">
                          <span className="font-mono tabular-nums">{t.id}</span> · {t.participantName} · {t.category} ·{" "}
                          {t.messages.length} {t.messages.length === 1 ? "message" : "messages"}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <SlaBadge ticket={t} />
                        <StatusBadge status={t.status} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {logging ? <LogTicketSheet onOpenChange={setLogging} /> : null}
      {open ? <TicketSheet ticket={open} onOpenChange={(o) => set({ open: o ? open.id : "" })} /> : null}
    </div>
  );
}

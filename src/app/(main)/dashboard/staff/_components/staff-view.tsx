"use client";

import { useId, useState } from "react";

import { Plus, Search, X } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { useStaff } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { formatCount, formatGBP, formatPercent } from "@/lib/format";
import { addStaff, setStaffStatus } from "@/lib/takaful/records-store";
import type { StaffMember } from "@/lib/takaful/types";
import { useRole } from "@/stores/role/role-provider";

import { PageHeader } from "../../_components/page-header";
import { StatusBadge } from "../../_components/status-badge";
import { ActionSheet } from "../../claims/[id]/_components/action-sheet";

const URL_DEFAULTS = { q: "", role: "all", status: "all", open: "" };
const ROLE_LABEL: Record<StaffMember["role"], string> = {
  claim_handler: "Claims handler",
  finance: "Finance",
  management: "Management",
};

function AccessButton({ member }: { readonly member: StaffMember }) {
  const { actor } = useRole();
  const { run, pending } = useAction();
  const suspend = member.status !== "Suspended";
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant={suspend ? "outline" : "default"} className="h-10 md:h-7">
          {suspend ? "Suspend" : "Reactivate"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {suspend ? "Suspend" : "Reactivate"} {member.name}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {suspend
              ? "They lose access to the dashboard until reactivated. Their open work stays assigned to them."
              : "They regain access with their current role and limits."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            onClick={() =>
              run(
                () => setStaffStatus(actor, member.id, suspend ? "Suspended" : "Active"),
                `${member.name} ${suspend ? "suspended" : "reactivated"}.`,
              )
            }
          >
            {suspend ? "Suspend" : "Reactivate"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function AddStaffSheet({
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onOpenChange: (o: boolean) => void;
}) {
  const { actor } = useRole();
  const { run, pending, error, clearError } = useAction();
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "claim_handler" as StaffMember["role"],
    title: "",
    department: "",
    limit: "5000",
  });
  const ids = { name: useId(), email: useId(), role: useId(), title: useId(), dept: useId(), limit: useId() };
  const update = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <ActionSheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) clearError();
      }}
      title="Add staff"
      description="Gives a new colleague access with a role and a daily approval limit."
      submitLabel="Add staff"
      pending={pending}
      error={error}
      onSubmit={() =>
        run(
          () =>
            addStaff(actor, {
              name: form.name,
              email: form.email,
              role: form.role,
              title: form.title,
              department: form.department,
              dailyApprovalLimit: Number.parseFloat(form.limit) || 0,
            }),
          `${form.name.trim()} added.`,
        )
      }
    >
      <Field>
        <FieldLabel htmlFor={ids.name}>Full name</FieldLabel>
        <Input id={ids.name} value={form.name} onChange={(e) => update({ name: e.target.value })} autoComplete="off" />
      </Field>
      <Field>
        <FieldLabel htmlFor={ids.email}>Work email</FieldLabel>
        <Input
          id={ids.email}
          type="email"
          value={form.email}
          onChange={(e) => update({ email: e.target.value })}
          autoComplete="off"
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={ids.role}>Role</FieldLabel>
          <Select value={form.role} onValueChange={(v) => update({ role: v as StaffMember["role"] })}>
            <SelectTrigger id={ids.role} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {(Object.keys(ROLE_LABEL) as StaffMember["role"][]).map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor={ids.limit}>Daily approval limit (£)</FieldLabel>
          <Input
            id={ids.limit}
            inputMode="decimal"
            value={form.limit}
            onChange={(e) => update({ limit: e.target.value })}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={ids.title}>Job title</FieldLabel>
        <Input
          id={ids.title}
          value={form.title}
          onChange={(e) => update({ title: e.target.value })}
          placeholder="e.g. Claims Handler"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={ids.dept}>Team (optional)</FieldLabel>
        <Input id={ids.dept} value={form.department} onChange={(e) => update({ department: e.target.value })} />
        <FieldDescription>Access is set in this app. No account or sign-in is created.</FieldDescription>
      </Field>
    </ActionSheet>
  );
}

function StaffSheet({
  member,
  onOpenChange,
}: {
  readonly member: StaffMember;
  readonly onOpenChange: (o: boolean) => void;
}) {
  const rows: [string, string][] = [
    ["Role", ROLE_LABEL[member.role]],
    ["Team", member.department],
    ["Email", member.email],
    ["Joined", member.joinedDate],
    ["Daily approval limit", member.dailyApprovalLimit === undefined ? "—" : formatGBP(member.dailyApprovalLimit)],
    ...(member.slaRate !== undefined
      ? ([["SLA met", formatPercent(member.slaRate, { isPercent: true })]] as [string, string][])
      : []),
    ...(member.claimsResolved !== undefined
      ? ([["Claims resolved", formatCount(member.claimsResolved)]] as [string, string][])
      : []),
    ...(member.avgResolutionDays !== undefined
      ? ([["Average resolution", `${member.avgResolutionDays} days`]] as [string, string][])
      : []),
    ...(member.csatScore !== undefined ? ([["Satisfaction", `${member.csatScore} / 5`]] as [string, string][]) : []),
    ...(member.accuracyRate !== undefined
      ? ([["Accuracy", formatPercent(member.accuracyRate, { isPercent: true })]] as [string, string][])
      : []),
    ...(member.fraudPreventedAmount !== undefined
      ? ([["Fraud prevented", formatGBP(member.fraudPreventedAmount)]] as [string, string][])
      : []),
  ];
  return (
    <Sheet open onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{member.name}</SheetTitle>
          <SheetDescription>{member.title}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4 pb-6">
          <StatusBadge status={member.status} />
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <AccessButton member={member} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function StaffView() {
  const staff = useStaff();
  const { values, set, reset } = useUrlState(URL_DEFAULTS);
  const [adding, setAdding] = useState(false);
  const needle = values.q.trim().toLowerCase();
  const rows = staff.filter(
    (s) =>
      (values.role === "all" || s.role === values.role) &&
      (values.status === "all" || s.status === values.status) &&
      (!needle || `${s.name} ${s.email} ${s.title}`.toLowerCase().includes(needle)),
  );
  const open = staff.find((s) => s.id === values.open);
  const filtersActive = values.q !== "" || values.role !== "all" || values.status !== "all";

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Staff and roles"
        description={`${formatCount(staff.filter((s) => s.status === "Active").length)} active of ${formatCount(staff.length)}`}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" />
            Add staff
          </Button>
        }
      />

      <Card className="gap-0 pb-0">
        <CardHeader className="border-b">
          <CardTitle role="heading" aria-level={2} className="font-semibold">
            Team
          </CardTitle>
          <CardDescription>Open a person to see performance and change their access.</CardDescription>
        </CardHeader>
        <div className="flex flex-col gap-2 border-b px-4 py-3 md:flex-row md:items-center">
          <InputGroup className="md:max-w-xs">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search staff"
              placeholder="Name, email or title"
              value={values.q}
              onChange={(e) => set({ q: e.target.value })}
            />
          </InputGroup>
          <div className="grid grid-cols-2 gap-2 md:flex">
            <Select value={values.role} onValueChange={(role) => set({ role })}>
              <SelectTrigger aria-label="Filter by role" className="w-full md:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All roles</SelectItem>
                  {(Object.keys(ROLE_LABEL) as StaffMember["role"][]).map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select value={values.status} onValueChange={(status) => set({ status })}>
              <SelectTrigger aria-label="Filter by status" className="w-full md:w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="On Leave">On leave</SelectItem>
                  <SelectItem value="Suspended">Suspended</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          {filtersActive ? (
            <Button variant="ghost" onClick={() => reset()} className="md:ml-auto">
              <X aria-hidden="true" />
              Clear filters
            </Button>
          ) : null}
        </div>
        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-muted-foreground text-sm">
            No staff match. Try clearing the filters.
          </p>
        ) : (
          <ul className="divide-y">
            {rows.map((s) => (
              <li key={s.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => set({ open: s.id })}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <Avatar className="size-9">
                    <AvatarFallback className="text-xs">{s.initials}</AvatarFallback>
                  </Avatar>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium underline-offset-4 hover:underline">{s.name}</span>
                    <span className="truncate text-muted-foreground text-xs">
                      {s.title.toLowerCase() === ROLE_LABEL[s.role].toLowerCase()
                        ? s.title
                        : `${s.title} · ${ROLE_LABEL[s.role]}`}
                    </span>
                  </span>
                </button>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="text-muted-foreground text-sm tabular-nums">
                    {s.dailyApprovalLimit === undefined ? "—" : `${formatGBP(s.dailyApprovalLimit)}/day`}
                  </span>
                  <StatusBadge status={s.status} />
                  <AccessButton member={s} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {adding ? <AddStaffSheet open onOpenChange={setAdding} /> : null}
      {open ? <StaffSheet member={open} onOpenChange={(o) => set({ open: o ? open.id : "" })} /> : null}
    </div>
  );
}

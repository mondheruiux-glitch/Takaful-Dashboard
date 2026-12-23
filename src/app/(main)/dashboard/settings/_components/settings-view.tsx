"use client";

import { useId, useState } from "react";

import { RotateCcw } from "lucide-react";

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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAction } from "@/hooks/use-action";
import { useSettings } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { ROLE_LABELS } from "@/lib/takaful/actors";
import {
  DEFAULT_ORGANISATION,
  type Organisation,
  resetDemoData,
  saveOrganisation,
  savePreferences,
  saveProfile,
} from "@/lib/takaful/records-store";
import { useRole } from "@/stores/role/role-provider";

import { PageHeader } from "../../_components/page-header";

const TAB_DEFAULTS = { tab: "profile" };

const NOTIFICATION_PREFS = [
  { key: "newClaim", label: "New claim submitted", defaultOn: true },
  { key: "claimStatus", label: "Claim status changes", defaultOn: true },
  { key: "documentVerified", label: "Document received or verified", defaultOn: true },
  { key: "failedCollection", label: "Failed Direct Debit", defaultOn: true },
  { key: "payoutRequest", label: "Payout needs co-signature", defaultOn: true },
  { key: "renewal", label: "Certificate renewal reminders", defaultOn: false },
  { key: "surplus", label: "Year-end surplus distribution", defaultOn: false },
] as const;

function ProfileTab() {
  const { actor, user } = useRole();
  const settings = useSettings();
  const saved = settings.profiles[actor.id];
  const [phone, setPhone] = useState(saved?.phone ?? "");
  const [jobTitle, setJobTitle] = useState(saved?.jobTitle ?? user.jobTitle);
  const { run, pending, error } = useAction();
  const ids = { name: useId(), email: useId(), phone: useId(), title: useId() };

  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Profile
        </CardTitle>
        <CardDescription>
          {ROLE_LABELS[actor.role as keyof typeof ROLE_LABELS] ?? actor.role} · staff ID {user.id}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex max-w-xl flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => saveProfile(actor, { phone, jobTitle }), "Profile saved.");
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={ids.name}>Name</FieldLabel>
              <Input id={ids.name} value={user.name} readOnly aria-readonly="true" />
            </Field>
            <Field>
              <FieldLabel htmlFor={ids.email}>Work email</FieldLabel>
              <Input id={ids.email} value={user.email} readOnly aria-readonly="true" />
            </Field>
          </div>
          <FieldDescription>Name and email come from your staff account and can’t be changed here.</FieldDescription>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={ids.title}>Job title</FieldLabel>
              <Input id={ids.title} value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor={ids.phone}>Phone (optional)</FieldLabel>
              <Input id={ids.phone} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
          </div>
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="w-fit" disabled={pending}>
            Save profile
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function NotificationsTab() {
  const { actor } = useRole();
  const settings = useSettings();
  const saved = settings.preferences[actor.id] ?? {};
  const { run } = useAction();
  const value = (key: string, fallback: boolean) => saved[key] ?? fallback;

  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Email notifications
        </CardTitle>
        <CardDescription>
          What you’d be emailed about. Saved as you change them. No emails are sent from here.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex max-w-xl flex-col divide-y">
          {NOTIFICATION_PREFS.map((p) => {
            const id = `pref-${p.key}`;
            return (
              <li key={p.key} className="flex items-center justify-between gap-4 py-3">
                <label htmlFor={id} className="text-sm">
                  {p.label}
                </label>
                <Switch
                  id={id}
                  checked={value(p.key, p.defaultOn)}
                  onCheckedChange={(checked) =>
                    run(
                      () =>
                        savePreferences(actor, {
                          ...Object.fromEntries(NOTIFICATION_PREFS.map((x) => [x.key, value(x.key, x.defaultOn)])),
                          [p.key]: checked,
                        }),
                      "",
                    )
                  }
                />
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function OrganisationTab() {
  const { actor, can } = useRole();
  const settings = useSettings();
  const [org, setOrg] = useState<Organisation>(settings.organisation ?? DEFAULT_ORGANISATION);
  const { run, pending, error } = useAction();
  const editable = can("system_override");
  const fields: { key: keyof Organisation; label: string; type?: string }[] = [
    { key: "name", label: "Organisation name" },
    { key: "fcaReference", label: "FCA registration reference" },
    { key: "shariahBoardReference", label: "Shariah Supervisory Board reference" },
    { key: "headOffice", label: "Registered head office" },
    { key: "supportEmail", label: "Support email", type: "email" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Organisation
        </CardTitle>
        <CardDescription>
          {editable ? "Shown on letters and schedules." : "Only a Super Admin can change these details."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex max-w-xl flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => saveOrganisation(actor, org), "Organisation details saved.");
          }}
        >
          {fields.map((f) => {
            const id = `org-${f.key}`;
            return (
              <Field key={f.key}>
                <FieldLabel htmlFor={id}>{f.label}</FieldLabel>
                <Input
                  id={id}
                  type={f.type ?? "text"}
                  value={org[f.key]}
                  readOnly={!editable}
                  aria-readonly={!editable || undefined}
                  onChange={(e) => setOrg((o) => ({ ...o, [f.key]: e.target.value }))}
                />
              </Field>
            );
          })}
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
          {editable ? (
            <Button type="submit" className="w-fit" disabled={pending}>
              Save organisation
            </Button>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

function SecurityTab() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [twoFactor, setTwoFactor] = useState(true);
  const { run } = useAction();
  const ids = { current: useId(), next: useId(), confirm: useId(), twoFactor: useId() };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={2} className="flex flex-wrap items-center gap-2 font-semibold">
            Password
          </CardTitle>
          <CardDescription>Passwords are checked on this device and never stored.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex max-w-md flex-col gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const found: typeof errors = {};
              if (!current) found.current = "Enter your current password.";
              if (next.length < 12) found.next = "Use at least 12 characters.";
              if (next && next === current) found.next = "Choose a different password from your current one.";
              if (confirm !== next) found.confirm = "The passwords don’t match.";
              setErrors(found);
              if (Object.keys(found).length > 0) return;
              run(() => ({ ok: true }), "Checked. Nothing was changed.");
              setCurrent("");
              setNext("");
              setConfirm("");
            }}
          >
            {(
              [
                ["current", "Current password", current, setCurrent, "current-password"],
                ["next", "New password", next, setNext, "new-password"],
                ["confirm", "Confirm new password", confirm, setConfirm, "new-password"],
              ] as const
            ).map(([key, label, value, setter, autoComplete]) => (
              <Field key={key} data-invalid={errors[key] ? true : undefined}>
                <FieldLabel htmlFor={ids[key]}>{label}</FieldLabel>
                <Input
                  id={ids[key]}
                  type="password"
                  autoComplete={autoComplete}
                  value={value}
                  onChange={(e) => setter(e.target.value)}
                  aria-invalid={errors[key] ? true : undefined}
                  aria-describedby={errors[key] ? `${ids[key]}-error` : undefined}
                />
                {errors[key] ? <FieldError id={`${ids[key]}-error`}>{errors[key]}</FieldError> : null}
              </Field>
            ))}
            <Button type="submit" className="w-fit">
              Update password
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={2} className="flex flex-wrap items-center gap-2 font-semibold">
            Two-factor authentication
          </CardTitle>
          <CardDescription>Shown for completeness. The setting isn’t saved.</CardDescription>
        </CardHeader>
        <CardContent>
          <Field orientation="horizontal" className="max-w-md justify-between">
            <FieldLabel htmlFor={ids.twoFactor}>Require a code at sign-in</FieldLabel>
            <Switch id={ids.twoFactor} checked={twoFactor} onCheckedChange={setTwoFactor} />
          </Field>
        </CardContent>
      </Card>
    </div>
  );
}

function DemoDataTab() {
  const { run, pending } = useAction();
  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Saved data
        </CardTitle>
        <CardDescription>
          Everything you do here is saved in this browser only. Reset it to go back to the starting data.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ul className="list-disc pl-5 text-muted-foreground text-sm">
          <li>Claim decisions, notes, documents and new claims</li>
          <li>Payouts, co-sign requests and the release record</li>
          <li>Direct Debit follow-ups and reconciliations</li>
          <li>Referrals, account changes, new members and certificates</li>
          <li>Staff changes, tickets, notification state and settings</li>
        </ul>
        <p className="text-muted-foreground text-sm">Your role and theme are kept.</p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="w-fit">
              <RotateCcw aria-hidden="true" />
              Reset saved data
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset all saved data in this browser?</AlertDialogTitle>
              <AlertDialogDescription>
                Everything listed is cleared and can’t be recovered. Other browsers aren’t affected.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={pending}
                onClick={() =>
                  run(
                    () => resetDemoData(),
                    (r) => `Saved data reset. ${r.value ?? 0} saved ${r.value === 1 ? "item" : "items"} cleared.`,
                  )
                }
              >
                Reset saved data
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}

export function SettingsView() {
  const { values, set } = useUrlState(TAB_DEFAULTS);
  const { actor } = useRole();

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Settings" description="Your profile and preferences, saved in this browser" />
      <Tabs value={values.tab} onValueChange={(tab) => set({ tab })}>
        <TabsList variant="line" className="w-full justify-start overflow-x-auto [scrollbar-width:none]">
          <TabsTrigger value="profile" className="flex-none">
            Profile
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex-none">
            Notifications
          </TabsTrigger>
          <TabsTrigger value="organisation" className="flex-none">
            Organisation
          </TabsTrigger>
          <TabsTrigger value="security" className="flex-none">
            Security
          </TabsTrigger>
          <TabsTrigger value="data" className="flex-none">
            Saved data
          </TabsTrigger>
        </TabsList>
        {/* Keyed by person so switching role shows that person's saved values. */}
        <TabsContent value="profile" className="mt-4">
          <ProfileTab key={actor.id} />
        </TabsContent>
        <TabsContent value="notifications" className="mt-4">
          <NotificationsTab />
        </TabsContent>
        <TabsContent value="organisation" className="mt-4">
          <OrganisationTab key={actor.id} />
        </TabsContent>
        <TabsContent value="security" className="mt-4">
          <SecurityTab />
        </TabsContent>
        <TabsContent value="data" className="mt-4">
          <DemoDataTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

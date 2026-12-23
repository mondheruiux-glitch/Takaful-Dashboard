import { CheckCircle2, Info } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCount, formatGBP, formatPercent } from "@/lib/format";
import { STAFF_MEMBERS } from "@/lib/takaful/mock-data";

const average = (values: number[]) => (values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0);

const TEAMS = [
  { role: "claim_handler", label: "Claims handlers" },
  { role: "finance", label: "Finance officers" },
  { role: "management", label: "Management" },
] as const;

export function TeamCapacity() {
  const fraudPrevented = STAFF_MEMBERS.reduce((s, m) => s + (m.fraudPreventedAmount ?? 0), 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Team
        </CardTitle>
        <CardDescription>Headcount, SLA met and daily approval limits</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {TEAMS.map((t) => {
            const members = STAFF_MEMBERS.filter((m) => m.role === t.role);
            const sla = average(members.flatMap((m) => (m.slaRate === undefined ? [] : [m.slaRate])));
            return (
              <li key={t.role} className="rounded-lg border p-3">
                <p className="text-muted-foreground text-sm">{t.label}</p>
                <p className="font-semibold text-2xl tabular-nums">{formatCount(members.length)}</p>
                <p className="text-muted-foreground text-xs">{formatPercent(sla, { isPercent: true })} SLA met</p>
              </li>
            );
          })}
        </ul>
        <table className="w-full text-sm">
          <caption className="sr-only">Daily approval limits by person</caption>
          <thead>
            <tr className="text-left text-muted-foreground text-xs">
              <th className="pb-2 font-medium">Person</th>
              <th className="pb-2 text-right font-medium">Daily limit</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {STAFF_MEMBERS.map((m) => (
              <tr key={m.id}>
                <td className="py-2">
                  <span className="font-medium">{m.name}</span>
                  <span className="block text-muted-foreground text-xs">{m.title}</span>
                </td>
                <td className="py-2 text-right tabular-nums">
                  {m.dailyApprovalLimit === undefined ? "—" : formatGBP(m.dailyApprovalLimit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-muted-foreground text-xs">
          Fraud prevented to date: {formatGBP(fraudPrevented)} (from staff records). Limits are shown, not yet enforced.
        </p>
      </CardContent>
    </Card>
  );
}

/** Only controls this demo actually applies, and how. */
const CONTROLS = [
  {
    title: "Two people for payouts over £10,000",
    detail: "Finance requests, Management or a Super Admin co-signs. The requester can’t co-sign.",
    enforced: true,
  },
  {
    title: "Handlers can’t release money",
    detail: "Release and co-sign need Finance, Management or Super Admin permissions.",
    enforced: true,
  },
  {
    title: "Payouts can’t be released twice",
    detail: "Each release re-checks saved data before it’s recorded.",
    enforced: true,
  },
  {
    title: "Release record",
    detail: "Who released, who co-signed and when — stored in this browser only, so it isn’t tamper-proof.",
    enforced: false,
  },
] as const;

export function GovernanceControls() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Controls
        </CardTitle>
        <CardDescription>What this app enforces. Not a substitute for server-side security.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3">
          {CONTROLS.map((c) => (
            <li key={c.title} className="flex gap-3">
              {c.enforced ? (
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-text" />
              ) : (
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              )}
              <span className="flex flex-col gap-0.5 text-sm">
                <span className="font-medium">
                  {c.title}
                  <span className="sr-only">{c.enforced ? " (enforced)" : " (limited)"}</span>
                </span>
                <span className="text-muted-foreground">{c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

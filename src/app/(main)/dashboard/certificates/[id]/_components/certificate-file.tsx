"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { ArrowLeft, Copy, Printer } from "lucide-react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { useCertificates, useClaims } from "@/hooks/use-takaful";
import { formatGBP } from "@/lib/format";
import type { Certificate } from "@/lib/takaful/types";

import { claimQueueItem } from "../../../_components/overview/claim-queue-item";
import { PageHeader } from "../../../_components/page-header";
import { StatusBadge } from "../../../_components/status-badge";
import { WorkQueue } from "../../../_components/work-queue";

function scheduleRows(c: Certificate): (readonly [string, string])[] {
  return [
    ["Certificate", c.id],
    ["Participant", `${c.participantName} (${c.participantId})`],
    ["Property", c.propertyAddress],
    ["Property type", c.propertyType],
    ["Cover", c.coverType === "Both" ? "Buildings and contents" : c.coverType],
    ["Buildings limit", formatGBP(c.buildingsLimit)],
    ["Contents limit", formatGBP(c.contentsLimit)],
    ["Monthly contribution", formatGBP(c.monthlyContribution, { pence: true })],
    ["Compulsory excess", formatGBP(c.compulsoryExcess)],
    ["Voluntary excess", formatGBP(c.voluntaryExcess)],
    ...(c.escapeOfWaterExcess !== undefined
      ? ([["Escape of water excess", formatGBP(c.escapeOfWaterExcess)]] as const)
      : []),
    ...(c.floodExcess !== undefined ? ([["Flood excess", formatGBP(c.floodExcess)]] as const) : []),
    ...(c.subsidenceExcess !== undefined ? ([["Subsidence excess", formatGBP(c.subsidenceExcess)]] as const) : []),
    ["Period of cover", `${c.startDate} to ${c.renewalDate}`],
    ["Payment", `${c.paymentFrequency ?? "Monthly"} · ${c.paymentMethod ?? "Direct Debit"}`],
    ["Contribution split", `Tabarru ${c.tabarruPercentage ?? 85}% · Wakala ${c.wakalahPercentage ?? 15}%`],
    ["Policy wording", c.policyWordingVersion ?? "—"],
  ];
}

function PrintableSchedule({ c }: { readonly c: Certificate }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <div data-print-root>
      <article data-print-paper className="font-sans text-[11pt]">
        <h1 className="mb-1 font-semibold text-[18pt]">Takaful UK — Certificate schedule</h1>
        <p className="mb-4">Home protection · {c.id}</p>
        <table className="w-full border-collapse">
          <tbody>
            {scheduleRows(c).map(([k, v]) => (
              <tr key={k} className="border-border border-b">
                <th className="py-1 pr-3 text-left font-medium">{k}</th>
                <td className="py-1">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4">Covered risks: {c.coveredRisks.join(", ")}</p>
        {c.endorsements?.length ? (
          <ul className="mt-2 list-disc pl-5">
            {c.endorsements.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : null}
      </article>
    </div>,
    document.body,
  );
}

async function copy(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied.`);
  } catch {
    toast.error(`Couldn’t copy. Select the ${label.toLowerCase()} and copy it manually.`);
  }
}

export function CertificateFile({ id }: { readonly id: string }) {
  const certificate = useCertificates().find((c) => c.id.toUpperCase() === id.toUpperCase());
  const claims = useClaims().filter((c) => c.certificateId === certificate?.id);

  if (!certificate) {
    return (
      <Empty className="min-h-[50vh]">
        <EmptyHeader>
          <EmptyTitle>
            <h1>Certificate {id} not found</h1>
          </EmptyTitle>
          <EmptyDescription>Check the ID, or it was created in another browser.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild variant="outline">
            <Link href="/dashboard/certificates">All certificates</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  const c = certificate;

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link href="/dashboard/certificates">
          <ArrowLeft aria-hidden="true" />
          All certificates
        </Link>
      </Button>

      <PageHeader
        title={c.id}
        description={
          <>
            <Link
              href={`/dashboard/participants/${c.participantId}`}
              className="text-brand-text underline-offset-4 hover:underline"
            >
              {c.participantName}
            </Link>{" "}
            · {c.propertyAddress}
          </>
        }
        meta={<StatusBadge status={c.status} />}
        actions={
          <>
            <Button variant="outline" onClick={() => copy(c.id, "Certificate ID")}>
              <Copy aria-hidden="true" />
              Copy ID
            </Button>
            <Button variant="outline" onClick={() => copy(c.propertyAddress, "Address")}>
              <Copy aria-hidden="true" />
              Copy address
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer aria-hidden="true" />
              Print schedule
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle role="heading" aria-level={2} className="font-semibold">
              Schedule
            </CardTitle>
            <CardDescription>The cover, limits and excesses on this certificate</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
              {scheduleRows(c).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-medium tabular-nums sm:text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
        <div className="flex flex-col gap-4 md:gap-6">
          <Card>
            <CardHeader>
              <CardTitle role="heading" aria-level={2} className="font-semibold">
                Covered risks
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {c.coveredRisks.map((r) => (
                <span key={r} className="rounded-md bg-muted px-2 py-0.5 text-sm">
                  {r}
                </span>
              ))}
            </CardContent>
          </Card>
          {c.securityFeatures?.length || c.endorsements?.length ? (
            <Card>
              <CardHeader>
                <CardTitle role="heading" aria-level={2} className="font-semibold">
                  Conditions
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm">
                {c.securityFeatures?.length ? (
                  <ul className="list-disc pl-5 text-muted-foreground">
                    {c.securityFeatures.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                ) : null}
                {c.endorsements?.length ? (
                  <ul className="list-disc pl-5">
                    {c.endorsements.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      <WorkQueue
        title="Claims on this certificate"
        items={claims.map((cl) => claimQueueItem(cl))}
        empty={{ title: "No claims", description: "No claims have been made on this certificate." }}
      />

      <PrintableSchedule c={c} />
    </div>
  );
}

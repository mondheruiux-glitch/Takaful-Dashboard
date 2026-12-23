"use client";

import { type ReactNode, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileUpload } from "@/components/file-upload";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useCertificates } from "@/hooks/use-takaful";
import { formatGBP } from "@/lib/format";
import { createClaim } from "@/lib/takaful/claim-store";
import { requiresCoSign } from "@/lib/takaful/rules";
import type { ClaimPriority, ClaimType } from "@/lib/takaful/types";
import { useRole } from "@/stores/role/role-provider";

import { PageHeader } from "../../../_components/page-header";
import { StatusBadge } from "../../../_components/status-badge";
import { StepForm } from "../../../_components/step-form";

const STEPS = ["Certificate", "Incident", "Safety", "Amount and evidence", "Review"] as const;
const DESCRIPTION_MIN = 20;

const CLAIM_TYPES: readonly { value: ClaimType; label: string }[] = [
  { value: "Storm", label: "Storm damage" },
  { value: "Escape of Water", label: "Escape of water" },
  { value: "Fire Damage", label: "Fire damage" },
  { value: "Flood", label: "Flood" },
  { value: "Theft", label: "Theft or burglary" },
  { value: "Accidental Damage", label: "Accidental damage" },
  { value: "Subsidence", label: "Subsidence" },
  { value: "Other", label: "Other" },
];

/** Same rule as createClaim: over £10,000 is High, an unsafe home or ongoing damage is Critical. */
function previewPriority(amount: number, safeToStay: boolean, ongoing: boolean): ClaimPriority {
  if (!safeToStay || ongoing) return "Critical";
  return amount > 10_000 ? "High" : "Medium";
}

function YesNo({
  name,
  legend,
  value,
  onChange,
  hint,
}: {
  readonly name: string;
  readonly legend: string;
  readonly value: boolean;
  readonly onChange: (v: boolean) => void;
  readonly hint?: string;
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <RadioGroup value={value ? "yes" : "no"} onValueChange={(v) => onChange(v === "yes")} className="flex gap-6">
        <Field orientation="horizontal" className="w-auto">
          <RadioGroupItem id={`${name}-yes`} value="yes" />
          <FieldLabel htmlFor={`${name}-yes`}>Yes</FieldLabel>
        </Field>
        <Field orientation="horizontal" className="w-auto">
          <RadioGroupItem id={`${name}-no`} value="no" />
          <FieldLabel htmlFor={`${name}-no`}>No</FieldLabel>
        </Field>
      </RadioGroup>
    </FieldSet>
  );
}

export function NewClaim() {
  const { actor } = useRole();
  const router = useRouter();
  const certificates = useCertificates().filter((c) => c.status !== "Cancelled");
  const { run, pending, error, clearError } = useAction();
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);
  const [form, setForm] = useState({
    certificateId: "",
    type: "Storm" as ClaimType,
    incidentDate: "",
    description: "",
    safeToStay: true,
    ongoing: false,
    emergencyServices: false,
    thirdParties: "",
    amount: "",
    files: [] as File[],
  });
  const update = (patch: Partial<typeof form>) => {
    setStepError(null);
    setForm((f) => ({ ...f, ...patch }));
  };
  const cert = certificates.find((c) => c.id === form.certificateId);
  const amount = Number.parseFloat(form.amount.replace(/[^\d.]/g, ""));
  const hasAmount = amount > 0;
  const excess = cert ? cert.compulsoryExcess + cert.voluntaryExcess : 0;
  const today = new Date().toISOString().slice(0, 10);
  const typeLabel = CLAIM_TYPES.find((t) => t.value === form.type)?.label ?? form.type;
  const priority = previewPriority(hasAmount ? amount : 0, form.safeToStay, form.ongoing);
  const descriptionLength = form.description.trim().length;

  const checkStep = (): string | null => {
    if (step === 0 && !cert) return "Choose the participant’s certificate.";
    if (step === 1) {
      if (!form.incidentDate) return "Enter the date of the incident.";
      if (form.incidentDate > today) return "The incident date can’t be in the future.";
      if (descriptionLength < DESCRIPTION_MIN) return `Describe what happened in at least ${DESCRIPTION_MIN} characters.`;
    }
    if (step === 3 && !hasAmount) return "Enter the estimated cost.";
    return null;
  };

  const next = () => {
    clearError();
    const problem = checkStep();
    setStepError(problem);
    if (problem) return;
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    let createdId = "";
    const ok = run(
      () => {
        const r = createClaim(actor, {
          certificateId: form.certificateId,
          type: form.type,
          incidentDate: form.incidentDate,
          description: form.description,
          amountClaimed: amount,
          safeToStay: form.safeToStay,
          ongoing: form.ongoing,
          emergencyServices: form.emergencyServices,
          thirdParties: form.thirdParties,
          files: form.files.map((file) => ({ name: file.name, sizeBytes: file.size })),
        });
        if (r.ok) createdId = r.value;
        return r;
      },
      (r) => `Claim ${r.value ?? ""} logged.`,
    );
    if (ok && createdId) router.push(`/dashboard/claims/${createdId}`);
  };

  const goTo = (i: number) => {
    setStepError(null);
    clearError();
    setStep(i);
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link href="/dashboard/claims">
          <ArrowLeft aria-hidden="true" />
          All claims
        </Link>
      </Button>
      <PageHeader
        title="Log a claim"
        description="Record a claim reported by phone, email or post. Staff see it in the queue straight away."
      />

      <StepForm
        steps={STEPS}
        current={step}
        title={STEPS[step]}
        error={stepError ?? error}
        pending={pending}
        submitLabel="Log claim"
        onBack={() => {
          setStepError(null);
          setStep((s) => Math.max(0, s - 1));
        }}
        onNext={next}
      >
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="flex min-w-0 flex-col gap-6">
            {step === 0 ? (
              <Field>
                <FieldLabel htmlFor="ncl-cert">Certificate</FieldLabel>
                <Select value={form.certificateId} onValueChange={(v) => update({ certificateId: v })}>
                  <SelectTrigger id="ncl-cert" className="w-full">
                    <SelectValue placeholder="Choose a certificate" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {certificates.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.participantName} · {c.id}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {cert ? (
                  <FieldDescription>
                    {cert.propertyAddress} · {cert.coverType === "Both" ? "Buildings and contents" : cert.coverType} ·
                    excess {formatGBP(excess)}
                  </FieldDescription>
                ) : (
                  <FieldDescription>Only active and pending certificates can be claimed on.</FieldDescription>
                )}
              </Field>
            ) : null}

            {step === 1 ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="ncl-type">What happened</FieldLabel>
                    <Select value={form.type} onValueChange={(v) => update({ type: v as ClaimType })}>
                      <SelectTrigger id="ncl-type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {CLAIM_TYPES.map((t) => (
                            <SelectItem key={t.value} value={t.value}>
                              {t.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="ncl-date">Date of incident</FieldLabel>
                    <Input
                      id="ncl-date"
                      type="date"
                      max={today}
                      value={form.incidentDate}
                      onChange={(e) => update({ incidentDate: e.target.value })}
                    />
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="ncl-desc">Description</FieldLabel>
                  <Textarea
                    id="ncl-desc"
                    rows={5}
                    value={form.description}
                    aria-describedby="ncl-desc-hint"
                    onChange={(e) => update({ description: e.target.value })}
                  />
                  <FieldDescription id="ncl-desc-hint">
                    {descriptionLength < DESCRIPTION_MIN
                      ? `${DESCRIPTION_MIN - descriptionLength} more characters needed. `
                      : ""}
                    Rooms or areas affected, how it happened, and what’s been done so far.
                  </FieldDescription>
                </Field>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <YesNo
                  name="ncl-safe"
                  legend="Is the home safe to stay in?"
                  value={form.safeToStay}
                  onChange={(v) => update({ safeToStay: v })}
                  hint="If not, the claim is marked Critical."
                />
                <YesNo
                  name="ncl-ongoing"
                  legend="Is the damage still happening?"
                  value={form.ongoing}
                  onChange={(v) => update({ ongoing: v })}
                  hint="For example, water still leaking. Marked Critical if yes."
                />
                <YesNo
                  name="ncl-emergency"
                  legend="Did emergency services attend?"
                  value={form.emergencyServices}
                  onChange={(v) => update({ emergencyServices: v })}
                />
                <Field>
                  <FieldLabel htmlFor="ncl-third">Third parties involved (optional)</FieldLabel>
                  <Input
                    id="ncl-third"
                    value={form.thirdParties}
                    onChange={(e) => update({ thirdParties: e.target.value })}
                    placeholder="Name and contact, e.g. neighbour, contractor"
                  />
                </Field>
              </>
            ) : null}

            {step === 3 ? (
              <>
                <Field>
                  <FieldLabel htmlFor="ncl-amount">Estimated cost (£)</FieldLabel>
                  <Input
                    id="ncl-amount"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={(e) => update({ amount: e.target.value })}
                    className="sm:w-60"
                  />
                  <FieldDescription>
                    {hasAmount && cert
                      ? `${formatGBP(Math.max(0, amount - excess))} after the excess, if approved in full.`
                      : "A quote or the participant’s estimate."}
                  </FieldDescription>
                </Field>
                <FieldSet>
                  <FieldLegend variant="label">Photos, quotes or reports</FieldLegend>
                  <FileUpload
                    id="ncl-files"
                    files={form.files}
                    onChange={(files) => update({ files })}
                    title="Add photos, quotes or reports"
                    hint="PDF, Word, Excel, CSV or images. Up to 10 files, 10 MB each. Optional."
                  />
                  <FieldDescription>Files are listed with the claim. The claim’s Evidence tab keeps them.</FieldDescription>
                </FieldSet>
              </>
            ) : null}

            {step === 4 && cert ? (
              <div className="flex flex-col gap-6">
                <ReviewSection title="Participant and certificate" onChange={() => goTo(0)}>
                  <Row label="Participant" value={`${cert.participantName} · ${cert.id}`} />
                  <Row label="Property" value={cert.propertyAddress} />
                </ReviewSection>
                <ReviewSection title="Incident" onChange={() => goTo(1)}>
                  <Row label="Type" value={typeLabel} />
                  <Row
                    label="Date"
                    value={new Date(form.incidentDate).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  />
                  <Row label="Description" value={form.description} />
                </ReviewSection>
                <ReviewSection title="Safety" onChange={() => goTo(2)}>
                  <Row label="Safe to stay" value={form.safeToStay ? "Yes" : "No"} />
                  <Row label="Damage ongoing" value={form.ongoing ? "Yes" : "No"} />
                  <Row label="Emergency services" value={form.emergencyServices ? "Yes" : "No"} />
                  <Row label="Third parties" value={form.thirdParties || "None"} />
                </ReviewSection>
                <ReviewSection title="Amount and evidence" onChange={() => goTo(3)}>
                  <Row label="Estimated cost" value={formatGBP(amount)} />
                  <Row label="Files" value={form.files.length ? form.files.map((file) => file.name).join(", ") : "None"} />
                </ReviewSection>
              </div>
            ) : null}
          </div>

          <ClaimSummary
            cert={cert}
            typeLabel={typeLabel}
            amount={hasAmount ? amount : 0}
            excess={excess}
            priority={priority}
            reasons={[
              !form.safeToStay ? "Home not safe to stay in" : null,
              form.ongoing ? "Damage still happening" : null,
            ].filter((r): r is string => r !== null)}
            step={step}
          />
        </div>
      </StepForm>
    </div>
  );
}

function ReviewSection({
  title,
  onChange,
  children,
}: {
  readonly title: string;
  readonly onChange: () => void;
  readonly children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-medium text-sm">{title}</h3>
        <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={onChange}>
          Change
          <span className="sr-only"> {title.toLowerCase()}</span>
        </Button>
      </div>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">{children}</dl>
    </section>
  );
}

function Row({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="contents">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words font-medium">{value}</dd>
    </div>
  );
}

function ClaimSummary({
  cert,
  typeLabel,
  amount,
  excess,
  priority,
  reasons,
  step,
}: {
  readonly cert: { readonly participantName: string; readonly id: string; readonly coverType: string } | undefined;
  readonly typeLabel: string;
  readonly amount: number;
  readonly excess: number;
  readonly priority: ClaimPriority;
  readonly reasons: readonly string[];
  readonly step: number;
}) {
  const net = Math.max(0, amount - excess);
  return (
    <aside aria-label="Claim summary" className="xl:sticky xl:top-20 xl:self-start">
      <Card size="sm">
        <CardHeader>
          <CardTitle role="heading" aria-level={2} className="font-semibold">
            Summary
          </CardTitle>
          <CardDescription>Updates as you go. Step {step + 1} of {STEPS.length}.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground text-xs">Participant</span>
            <span className="font-medium">{cert ? cert.participantName : "Not chosen yet"}</span>
            {cert ? <span className="font-mono text-muted-foreground text-xs tabular-nums">{cert.id}</span> : null}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground text-xs">Type</span>
            <span>{typeLabel}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground text-xs">Priority</span>
            <span>
              <StatusBadge status={priority} />
            </span>
            {reasons.length > 0 ? <span className="text-muted-foreground text-xs">{reasons.join(" · ")}</span> : null}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground text-xs">Estimated cost</span>
            <span className="font-medium tabular-nums">{amount > 0 ? formatGBP(amount) : "—"}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground text-xs">Expected payment after excess</span>
            <span className="font-medium tabular-nums">{amount > 0 ? formatGBP(net) : "—"}</span>
            {amount > 0 && excess > 0 ? (
              <span className="text-muted-foreground text-xs">Excess {formatGBP(excess)}</span>
            ) : null}
            {amount > 0 && requiresCoSign(amount) ? (
              <span className="text-muted-foreground text-xs">Over £10,000: needs a co-signature before payment.</span>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </aside>
  );
}

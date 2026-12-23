"use client";

import { useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAction } from "@/hooks/use-action";
import { formatGBP } from "@/lib/format";
import { createCertificate, type NewCertificateInput } from "@/lib/takaful/records-store";
import type { Certificate } from "@/lib/takaful/types";
import { useRole } from "@/stores/role/role-provider";

import { PageHeader } from "../../../_components/page-header";
import { StepForm } from "../../../_components/step-form";

const STEPS = ["Member and property", "Cover and limits", "Terms", "Review"] as const;

const today = () => new Date().toISOString().slice(0, 10);

function TextField({
  id,
  label,
  value,
  onChange,
  type = "text",
  hint,
  inputMode,
  autoComplete,
}: {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (v: string) => void;
  readonly type?: string;
  readonly hint?: string;
  readonly inputMode?: "decimal" | "email" | "tel";
  readonly autoComplete?: string;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
    </Field>
  );
}

export function NewCertificate() {
  const { actor } = useRole();
  const router = useRouter();
  const { run, pending, error, clearError } = useAction();
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);
  const [form, setForm] = useState({
    participantName: "",
    email: "",
    phone: "",
    propertyAddress: "",
    propertyType: "House" as Certificate["propertyType"],
    coverType: "Both" as Certificate["coverType"],
    buildingsLimit: "350000",
    contentsLimit: "50000",
    voluntaryExcess: "0",
    monthlyContribution: "38.50",
    startDate: today(),
  });
  const update = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const num = (v: string) => Number.parseFloat(v.replace(/[^\d.]/g, ""));

  const input: NewCertificateInput = {
    participantName: form.participantName,
    email: form.email,
    phone: form.phone,
    propertyAddress: form.propertyAddress,
    propertyType: form.propertyType,
    coverType: form.coverType,
    buildingsLimit: num(form.buildingsLimit) || 0,
    contentsLimit: num(form.contentsLimit) || 0,
    voluntaryExcess: num(form.voluntaryExcess) || 0,
    monthlyContribution: num(form.monthlyContribution) || 0,
    startDate: form.startDate,
  };

  const checkStep = (): string | null => {
    if (step === 0) {
      if (!form.participantName.trim()) return "Enter the member’s full name.";
      if (!/^\S+@\S+\.\S+$/.test(form.email)) return "Enter a valid email address.";
      if (!form.propertyAddress.trim()) return "Enter the property address.";
    }
    if (step === 1) {
      if (form.coverType !== "Contents" && !(input.buildingsLimit > 0)) return "Enter a buildings limit.";
      if (form.coverType !== "Buildings" && !(input.contentsLimit > 0)) return "Enter a contents limit.";
    }
    if (step === 2) {
      if (!(input.monthlyContribution > 0)) return "Enter the monthly contribution.";
      if (!form.startDate) return "Choose a start date.";
    }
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
        const r = createCertificate(actor, input);
        if (r.ok) createdId = r.value;
        return r;
      },
      (r) => `Certificate ${r.value ?? ""} created for ${form.participantName.trim()}.`,
    );
    if (ok && createdId) router.push(`/dashboard/certificates/${createdId}`);
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link href="/dashboard/certificates">
          <ArrowLeft aria-hidden="true" />
          All certificates
        </Link>
      </Button>
      <PageHeader title="New certificate" description="Add a member and issue their home cover certificate." />

      <StepForm
        steps={STEPS}
        current={step}
        title={STEPS[step]}
        error={stepError ?? error}
        pending={pending}
        submitLabel="Create certificate"
        onBack={() => {
          setStepError(null);
          setStep((s) => Math.max(0, s - 1));
        }}
        onNext={next}
      >
        {step === 0 ? (
          <>
            <TextField
              id="nc-name"
              label="Full name"
              value={form.participantName}
              onChange={(v) => update({ participantName: v })}
              autoComplete="off"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                id="nc-email"
                label="Email"
                type="email"
                inputMode="email"
                value={form.email}
                onChange={(v) => update({ email: v })}
                autoComplete="off"
              />
              <TextField
                id="nc-phone"
                label="Phone (optional)"
                type="tel"
                inputMode="tel"
                value={form.phone}
                onChange={(v) => update({ phone: v })}
                autoComplete="off"
              />
            </div>
            <TextField
              id="nc-address"
              label="Property address"
              value={form.propertyAddress}
              onChange={(v) => update({ propertyAddress: v })}
              hint="Include the postcode, e.g. 14 Elm Street, Birmingham, B1 2PQ"
            />
            <Field>
              <FieldLabel htmlFor="nc-type">Property type</FieldLabel>
              <Select
                value={form.propertyType}
                onValueChange={(v) => update({ propertyType: v as Certificate["propertyType"] })}
              >
                <SelectTrigger id="nc-type" className="w-full sm:w-60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {(["House", "Flat", "Maisonette", "Bungalow", "Other"] as const).map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Field>
              <FieldLabel htmlFor="nc-cover">Cover</FieldLabel>
              <Select
                value={form.coverType}
                onValueChange={(v) => update({ coverType: v as Certificate["coverType"] })}
              >
                <SelectTrigger id="nc-cover" className="w-full sm:w-72">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Both">Buildings and contents</SelectItem>
                    <SelectItem value="Buildings">Buildings only</SelectItem>
                    <SelectItem value="Contents">Contents only</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {form.coverType !== "Contents" ? (
                <TextField
                  id="nc-bl"
                  label="Buildings limit (£)"
                  inputMode="decimal"
                  value={form.buildingsLimit}
                  onChange={(v) => update({ buildingsLimit: v })}
                />
              ) : null}
              {form.coverType !== "Buildings" ? (
                <TextField
                  id="nc-cl"
                  label="Contents limit (£)"
                  inputMode="decimal"
                  value={form.contentsLimit}
                  onChange={(v) => update({ contentsLimit: v })}
                />
              ) : null}
            </div>
            <TextField
              id="nc-ve"
              label="Voluntary excess (£)"
              inputMode="decimal"
              value={form.voluntaryExcess}
              onChange={(v) => update({ voluntaryExcess: v })}
              hint="Added to the £300 compulsory excess on every claim."
            />
          </>
        ) : null}

        {step === 2 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              id="nc-mc"
              label="Monthly contribution (£)"
              inputMode="decimal"
              value={form.monthlyContribution}
              onChange={(v) => update({ monthlyContribution: v })}
              hint="Collected by Direct Debit."
            />
            <TextField
              id="nc-start"
              label="Start date"
              type="date"
              value={form.startDate}
              onChange={(v) => update({ startDate: v })}
              hint="Cover runs for 12 months."
            />
          </div>
        ) : null}

        {step === 3 ? (
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
            {(
              [
                ["Member", `${form.participantName} · ${form.email}${form.phone ? ` · ${form.phone}` : ""}`],
                ["Property", `${form.propertyAddress} (${form.propertyType})`],
                ["Cover", form.coverType === "Both" ? "Buildings and contents" : `${form.coverType} only`],
                ...(form.coverType !== "Contents"
                  ? ([["Buildings limit", formatGBP(input.buildingsLimit)]] as const)
                  : []),
                ...(form.coverType !== "Buildings"
                  ? ([["Contents limit", formatGBP(input.contentsLimit)]] as const)
                  : []),
                ["Excess", `${formatGBP(300)} compulsory + ${formatGBP(input.voluntaryExcess)} voluntary`],
                ["Monthly contribution", formatGBP(input.monthlyContribution, { pence: true })],
                [
                  "Start date",
                  new Date(form.startDate).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }),
                ],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-medium sm:text-right">{v}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </StepForm>
    </div>
  );
}

"use client";

import type { FormEvent, ReactNode } from "react";

import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StepFormProps {
  readonly steps: readonly string[];
  readonly current: number;
  readonly title: string;
  readonly description?: string;
  /** Message from step validation, a refused rule or a failed save. */
  readonly error?: string | null;
  readonly pending?: boolean;
  readonly submitLabel: string;
  readonly onBack: () => void;
  /** Called for Next and for the final submit. */
  readonly onNext: () => void;
  readonly children: ReactNode;
}

/** Multi-step form shell: step list, one step's fields, inline error, Back / Next. */
export function StepForm({
  steps,
  current,
  title,
  description,
  error,
  pending,
  submitLabel,
  onBack,
  onNext,
  children,
}: StepFormProps) {
  const last = current === steps.length - 1;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onNext();
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <nav aria-label="Steps">
        <ol className="flex gap-2 overflow-x-auto [scrollbar-width:none] lg:flex-col">
          {steps.map((step, i) => (
            <li
              key={step}
              aria-current={i === current ? "step" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm",
                i === current && "bg-muted font-medium",
                i > current && "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full border text-xs tabular-nums",
                  i < current && "border-transparent bg-primary text-primary-foreground",
                )}
              >
                {i < current ? <Check aria-hidden="true" className="size-3.5" /> : i + 1}
              </span>
              {step}
              {i < current ? <span className="sr-only"> (done)</span> : null}
            </li>
          ))}
        </ol>
      </nav>

      <Card>
        <form onSubmit={submit} noValidate>
          <CardHeader>
            <CardTitle role="heading" aria-level={2} className="font-semibold">
              {title}
            </CardTitle>
            {description ? <CardDescription>{description}</CardDescription> : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-5 pt-4">
            {children}
            {error ? (
              <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-destructive text-sm">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-between gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={onBack} disabled={current === 0}>
                Back
              </Button>
              <Button type="submit" disabled={pending}>
                {last ? submitLabel : "Continue"}
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}

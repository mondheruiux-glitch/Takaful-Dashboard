"use client";

import type { FormEvent, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";

interface ActionSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly description: ReactNode;
  readonly submitLabel: string;
  readonly destructive?: boolean;
  readonly pending?: boolean;
  /** Message from a refused rule or failed save. Shown inline; the form keeps its input. */
  readonly error?: string | null;
  /** Return true to close. */
  readonly onSubmit: () => boolean;
  readonly children: ReactNode;
}

/** Side sheet for one multi-field decision. Closes only after the save succeeds. */
export function ActionSheet({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  destructive,
  pending,
  error,
  onSubmit,
  children,
}: ActionSheetProps) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (onSubmit()) onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg">
        <form onSubmit={submit} className="flex h-full min-h-0 flex-col">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>{description}</SheetDescription>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">{children}</div>
          {error ? (
            <p role="alert" className="mx-4 rounded-md bg-destructive/10 px-3 py-2 text-destructive text-sm">
              {error}
            </p>
          ) : null}
          <SheetFooter className="border-t">
            <Button type="submit" disabled={pending} variant={destructive ? "destructive" : "default"}>
              {submitLabel}
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PageHeaderProps {
  readonly title: string;
  readonly description?: ReactNode;
  /** Small context badges under the title (period, counts, live status). */
  readonly meta?: ReactNode;
  /** Right-aligned actions. Keep one primary (filled) button. */
  readonly actions?: ReactNode;
  readonly className?: string;
}

export function PageHeader({ title, description, meta, actions, className }: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between", className)}>
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-balance font-semibold text-2xl leading-tight tracking-tight sm:text-3xl">{title}</h1>
        {description ? <p className="max-w-2xl text-muted-foreground text-sm">{description}</p> : null}
        {meta ? <div className="mt-1 flex flex-wrap items-center gap-2">{meta}</div> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

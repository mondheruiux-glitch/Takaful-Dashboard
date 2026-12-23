import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type KpiTone = "positive" | "negative" | "neutral";

export interface KpiItem {
  readonly label: string;
  readonly value: string;
  /** What the figure means and its period, e.g. "Pool ÷ claims paid · Jul 2026". */
  readonly definition: string;
  readonly delta?: { readonly text: string; readonly tone: KpiTone; readonly label?: string };
}

const toneClass: Record<KpiTone, string> = {
  positive: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  negative: "bg-rose-500/10 text-rose-800 dark:text-rose-300",
  neutral: "bg-muted text-muted-foreground",
};

const toneIcon = { positive: ArrowUpRight, negative: ArrowDownRight, neutral: Minus } as const;

/** One bordered strip of divided figures. 2 columns on mobile, up to 4 at xl. */
export function KpiStrip({ items, className }: { readonly items: readonly KpiItem[]; readonly className?: string }) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-border shadow-xs ring-1 ring-foreground/10 xl:grid-cols-4",
        className,
      )}
    >
      {items.map((item) => {
        const Icon = item.delta ? toneIcon[item.delta.tone] : null;
        return (
          <div key={item.label} className="flex min-w-0 flex-col gap-2 bg-card p-3 sm:p-4">
            <dt className="text-muted-foreground text-sm">{item.label}</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-xl tabular-nums leading-none tracking-tight sm:text-2xl">
                {item.value}
              </span>
              {item.delta && Icon ? (
                <Badge className={cn("tabular-nums", toneClass[item.delta.tone])}>
                  <Icon aria-hidden="true" />
                  {item.delta.text}
                  {item.delta.label ? <span className="sr-only"> {item.delta.label}</span> : null}
                </Badge>
              ) : null}
            </dd>
            <dd className="text-muted-foreground text-xs">{item.definition}</dd>
          </div>
        );
      })}
    </dl>
  );
}

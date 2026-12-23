import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatGBP } from "@/lib/format";
import { contributionSplit, reportedBalances } from "@/lib/takaful/metrics";

const SWATCH = { "chart-1": "bg-chart-1", "chart-2": "bg-chart-2", "chart-3": "bg-chart-3" } as const;

export function ContributionSplit() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Contribution split
        </CardTitle>
        <CardDescription>
          How each contribution is allocated · {contributionSplit.map((s) => s.pct).join(" / ")}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {/* Single stacked bar; segments separated by a 2px surface gap. */}
        <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
          {contributionSplit.map((s) => (
            <div
              key={s.key}
              className={`${SWATCH[s.token]} h-full first:rounded-l-full last:rounded-r-full`}
              style={{ width: `${s.pct}%` }}
            />
          ))}
        </div>
        <ul className="flex flex-col gap-2">
          {contributionSplit.map((s) => (
            <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className={`${SWATCH[s.token]} h-3 w-1 rounded-full`} />
                {s.label}
              </span>
              <span className="font-medium tabular-nums">{s.pct}%</span>
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t pt-3 text-sm">
          <dt className="text-muted-foreground">Claims reserve</dt>
          <dd className="text-right font-medium tabular-nums">{formatGBP(reportedBalances.claimsReserve)}</dd>
          <dt className="text-muted-foreground">Wakala fees to date</dt>
          <dd className="text-right font-medium tabular-nums">{formatGBP(reportedBalances.wakalaFeesToDate)}</dd>
        </dl>
        <p className="text-muted-foreground text-xs">
          Recorded balances, not derived from the split. The wakala total is awaiting confirmation from Finance.
        </p>
      </CardContent>
    </Card>
  );
}

"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useClaims } from "@/hooks/use-takaful";
import { formatCount, formatGBP, formatGBPCompact, formatMultiple, formatPercent } from "@/lib/format";
import { claimsCover, claimsToContributions, PERIOD_LABEL } from "@/lib/takaful/metrics";
import { isWithHandler } from "@/lib/takaful/rules";

import { KpiStrip } from "../../_components/kpi-strip";
import { PageHeader } from "../../_components/page-header";

const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 12 };

/** Carried over from the original Risk page. No source data behind these figures. */
const DEMO_PERIL_EXPOSURE = [
  { peril: "Storm and wind", pct: 42 },
  { peril: "Fire and explosion", pct: 28 },
  { peril: "Flood and water", pct: 18 },
  { peril: "Theft and break-in", pct: 12 },
];

const DEMO_REGIONAL_VALUE = [
  { region: "Greater London", value: 1_240_000 },
  { region: "West Midlands", value: 890_000 },
  { region: "Greater Manchester", value: 620_000 },
  { region: "West Yorkshire", value: 450_000 },
  { region: "Bristol and South", value: 310_000 },
];

function HorizontalBars({
  data,
  categoryKey,
  valueKey,
  label,
  color,
  format,
  height,
}: {
  readonly data: readonly Record<string, string | number>[];
  readonly categoryKey: string;
  readonly valueKey: string;
  readonly label: string;
  readonly color: string;
  readonly format: (v: number) => string;
  readonly height: string;
}) {
  const reduceMotion = usePrefersReducedMotion();
  const config = { [valueKey]: { label, color } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className={`aspect-auto w-full ${height}`}>
      <BarChart data={[...data]} layout="vertical" margin={{ left: 4, right: 16 }} accessibilityLayer>
        <CartesianGrid horizontal={false} />
        <XAxis
          type="number"
          tickLine={false}
          axisLine={false}
          tick={AXIS_TICK}
          tickFormatter={(v: number) => format(v)}
        />
        <YAxis type="category" dataKey={categoryKey} tickLine={false} axisLine={false} tick={AXIS_TICK} width={128} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(v) => format(Number(v))} />} />
        <Bar
          isAnimationActive={!reduceMotion}
          dataKey={valueKey}
          fill={`var(--color-${valueKey})`}
          radius={[0, 4, 4, 0]}
          maxBarSize={22}
        />
      </BarChart>
    </ChartContainer>
  );
}

function DataTableView({ rows }: { readonly rows: readonly (readonly [string, string])[] }) {
  return (
    <details className="text-sm">
      <summary className="w-fit cursor-pointer rounded-md text-brand-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
        View as table
      </summary>
      <Table className="mt-2">
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead className="text-right">Value</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([k, v]) => (
            <TableRow key={k}>
              <TableCell>{k}</TableCell>
              <TableCell className="text-right tabular-nums">{v}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </details>
  );
}

export function RiskView() {
  const _reduceMotion = usePrefersReducedMotion();
  const claims = useClaims();
  const open = claims.filter((c) => isWithHandler(c.status) || c.status === "Approved");
  const byType = Object.values(
    open.reduce<Record<string, { type: string; value: number; count: number }>>((acc, c) => {
      const entry = acc[c.type] ?? { type: c.type, value: 0, count: 0 };
      entry.value += c.amountClaimed;
      entry.count += 1;
      acc[c.type] = entry;
      return acc;
    }, {}),
  ).sort((a, b) => b.value - a.value);
  const openValue = open.reduce((s, c) => s + c.amountClaimed, 0);
  const largest = byType[0];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="Risk" description={`Where the pool is exposed · ${PERIOD_LABEL}`} />

      <KpiStrip
        items={[
          { label: "Claims cover", value: formatMultiple(claimsCover.value), definition: claimsCover.definition },
          {
            label: "Claims ÷ contributions",
            value: formatPercent(claimsToContributions.value),
            definition: claimsToContributions.definition,
          },
          {
            label: "Open claim value",
            value: formatGBP(openValue),
            definition: `${formatCount(open.length)} claims not yet paid or rejected`,
          },
          {
            label: "Largest open peril",
            value: largest?.type ?? "—",
            definition: largest
              ? `${formatGBP(largest.value)} across ${largest.count} ${largest.count === 1 ? "claim" : "claims"}`
              : "No open claims",
          },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={2} className="font-semibold">
            Open claims by type
          </CardTitle>
          <CardDescription>Amount claimed on claims not yet paid or rejected · live</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {byType.length === 0 ? (
            <p className="text-muted-foreground text-sm">No open claims.</p>
          ) : (
            <HorizontalBars
              data={byType}
              categoryKey="type"
              valueKey="value"
              label="Amount claimed"
              color="var(--chart-1)"
              format={formatGBPCompact}
              height="h-56"
            />
          )}
          <DataTableView rows={byType.map((t) => [`${t.type} (${t.count})`, formatGBP(t.value)] as const)} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2} className="flex flex-wrap items-center gap-2 font-semibold">
              Exposure by peril
            </CardTitle>
            <CardDescription>Share of insured value by main peril · estimates</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <HorizontalBars
              data={DEMO_PERIL_EXPOSURE}
              categoryKey="peril"
              valueKey="pct"
              label="Share of insured value"
              color="var(--chart-2)"
              format={(v) => `${v}%`}
              height="h-48"
            />
            <DataTableView rows={DEMO_PERIL_EXPOSURE.map((p) => [p.peril, `${p.pct}%`] as const)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2} className="flex flex-wrap items-center gap-2 font-semibold">
              Insured value by region
            </CardTitle>
            <CardDescription>Total insured value by region · estimates</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <HorizontalBars
              data={DEMO_REGIONAL_VALUE}
              categoryKey="region"
              valueKey="value"
              label="Insured value"
              color="var(--chart-2)"
              format={formatGBPCompact}
              height="h-56"
            />
            <DataTableView rows={DEMO_REGIONAL_VALUE.map((r) => [r.region, formatGBP(r.value)] as const)} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

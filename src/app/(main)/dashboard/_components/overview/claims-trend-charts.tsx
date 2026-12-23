"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { formatGBP, formatGBPCompact } from "@/lib/format";
import { CLAIMS_TREND } from "@/lib/takaful/mock-data";

const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 12 };

const countConfig = { count: { label: "Claims", color: "var(--chart-1)" } } satisfies ChartConfig;
const valueConfig = { value: { label: "Value claimed", color: "var(--chart-2)" } } satisfies ChartConfig;

/**
 * Claim volume and value as two aligned charts sharing the month axis.
 * Replaces the original dual-axis chart (two y-scales on one plot misleads).
 */
export function ClaimsTrendCharts() {
  const reduceMotion = usePrefersReducedMotion();
  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Claims volume and value
        </CardTitle>
        <CardDescription>Claims submitted per month, Jan–Jul 2026</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <figure className="flex flex-col gap-2">
            <figcaption className="text-muted-foreground text-sm">Number of claims</figcaption>
            <ChartContainer config={countConfig} className="aspect-auto h-48 w-full">
              <BarChart data={CLAIMS_TREND} margin={{ left: 0, right: 8, top: 8 }} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tick={AXIS_TICK} />
                <YAxis width={28} tickLine={false} axisLine={false} allowDecimals={false} tick={AXIS_TICK} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <Bar
                  isAnimationActive={!reduceMotion}
                  dataKey="count"
                  fill="var(--color-count)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ChartContainer>
          </figure>
          <figure className="flex flex-col gap-2">
            <figcaption className="text-muted-foreground text-sm">Value claimed</figcaption>
            <ChartContainer config={valueConfig} className="aspect-auto h-48 w-full">
              <BarChart data={CLAIMS_TREND} margin={{ left: 0, right: 8, top: 8 }} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tick={AXIS_TICK} />
                <YAxis
                  width={44}
                  tickLine={false}
                  axisLine={false}
                  tick={AXIS_TICK}
                  tickFormatter={(v: number) => formatGBPCompact(v)}
                />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent formatter={(v) => formatGBP(Number(v))} />}
                />
                <Bar
                  isAnimationActive={!reduceMotion}
                  dataKey="value"
                  fill="var(--color-value)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ChartContainer>
          </figure>
        </div>
        <details className="text-sm">
          <summary className="w-fit cursor-pointer rounded-md text-brand-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            View as table
          </summary>
          <Table className="mt-2">
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Claims</TableHead>
                <TableHead className="text-right">Value claimed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {CLAIMS_TREND.map((row) => (
                <TableRow key={row.month}>
                  <TableCell>{row.month} 2026</TableCell>
                  <TableCell className="text-right tabular-nums">{row.count}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatGBP(row.value)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </details>
      </CardContent>
    </Card>
  );
}

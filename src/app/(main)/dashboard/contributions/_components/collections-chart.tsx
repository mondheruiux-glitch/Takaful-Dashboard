"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { formatGBP, formatGBPCompact } from "@/lib/format";
import { CONTRIBUTION_TREND } from "@/lib/takaful/mock-data";

const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 12 };
const config = {
  collected: { label: "Collected", color: "var(--chart-1)" },
  failed: { label: "Failed", color: "var(--chart-5)" },
} satisfies ChartConfig;

/** Monthly contributions due, split into collected and failed. Stacked: the bar height is the amount due. */
export function CollectionsChart() {
  const reduceMotion = usePrefersReducedMotion();
  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Monthly collections
        </CardTitle>
        <CardDescription>Contributions due, collected and failed, Jan–Jul 2026</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ChartContainer config={config} className="aspect-auto h-56 w-full">
          <BarChart data={CONTRIBUTION_TREND} margin={{ left: 0, right: 8, top: 8 }} accessibilityLayer>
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
              content={
                <ChartTooltipContent
                  formatter={(v, name) =>
                    `${config[name as keyof typeof config]?.label ?? name}: ${formatGBP(Number(v))}`
                  }
                />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar
              isAnimationActive={!reduceMotion}
              dataKey="collected"
              stackId="due"
              fill="var(--color-collected)"
              maxBarSize={32}
            />
            <Bar
              isAnimationActive={!reduceMotion}
              dataKey="failed"
              stackId="due"
              fill="var(--color-failed)"
              radius={[4, 4, 0, 0]}
              maxBarSize={32}
            />
          </BarChart>
        </ChartContainer>
        <details className="text-sm">
          <summary className="w-fit cursor-pointer rounded-md text-brand-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            View as table
          </summary>
          <Table className="mt-2">
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Due</TableHead>
                <TableHead className="text-right">Collected</TableHead>
                <TableHead className="text-right">Failed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {CONTRIBUTION_TREND.map((r) => (
                <TableRow key={r.month}>
                  <TableCell>{r.month} 2026</TableCell>
                  <TableCell className="text-right tabular-nums">{formatGBP(r.total)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatGBP(r.collected)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatGBP(r.failed)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </details>
      </CardContent>
    </Card>
  );
}

"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { formatGBP, formatGBPCompact } from "@/lib/format";
import { POOL_HISTORY } from "@/lib/takaful/mock-data";

// Axis text uses the muted text token so it meets 4.5:1 in both themes (Recharts defaults to #666).
const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 12 };

const chartConfig = {
  balance: { label: "Pool balance", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function PoolBalanceChart() {
  const reduceMotion = usePrefersReducedMotion();
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Pool balance
        </CardTitle>
        <CardDescription>Month-end balance, Jan–Jul 2026</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full">
          <AreaChart data={POOL_HISTORY} margin={{ left: 4, right: 12, top: 8 }} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tick={AXIS_TICK} />
            <YAxis
              width={52}
              tickLine={false}
              axisLine={false}
              tickMargin={4}
              tick={AXIS_TICK}
              tickFormatter={(value: number) => formatGBPCompact(value)}
            />
            <ChartTooltip
              cursor={{ strokeDasharray: "3 3" }}
              content={<ChartTooltipContent formatter={(value) => formatGBP(Number(value))} indicator="line" />}
            />
            <Area
              isAnimationActive={!reduceMotion}
              dataKey="balance"
              type="monotone"
              stroke="var(--color-balance)"
              strokeWidth={2}
              fill="var(--color-balance)"
              fillOpacity={0.12}
              activeDot={{ r: 4 }}
            />
          </AreaChart>
        </ChartContainer>

        <details className="text-sm">
          <summary className="w-fit cursor-pointer rounded-md text-brand-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            View as table
          </summary>
          <Table className="mt-2">
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {POOL_HISTORY.map((row) => (
                <TableRow key={row.month}>
                  <TableCell>{row.month} 2026</TableCell>
                  <TableCell className="text-right tabular-nums">{formatGBP(row.balance)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </details>
      </CardContent>
    </Card>
  );
}

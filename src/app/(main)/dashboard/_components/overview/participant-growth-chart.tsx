"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { formatCount } from "@/lib/format";
import { PARTICIPANT_GROWTH } from "@/lib/takaful/mock-data";

const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 12 };
const config = { participants: { label: "Active participants", color: "var(--chart-2)" } } satisfies ChartConfig;

export function ParticipantGrowthChart() {
  const reduceMotion = usePrefersReducedMotion();
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          Participant growth
        </CardTitle>
        <CardDescription>Active certificates at month end, Jan–Jul 2026</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ChartContainer config={config} className="aspect-auto h-56 w-full">
          <AreaChart data={PARTICIPANT_GROWTH} margin={{ left: 4, right: 12, top: 8 }} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tick={AXIS_TICK} />
            <YAxis
              width={44}
              tickLine={false}
              axisLine={false}
              tick={AXIS_TICK}
              domain={["dataMin - 50", "dataMax + 20"]}
              tickFormatter={(v: number) => formatCount(v)}
            />
            <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<ChartTooltipContent indicator="line" />} />
            <Area
              isAnimationActive={!reduceMotion}
              dataKey="participants"
              type="monotone"
              stroke="var(--color-participants)"
              strokeWidth={2}
              fill="var(--color-participants)"
              fillOpacity={0.12}
              activeDot={{ r: 4 }}
            />
          </AreaChart>
        </ChartContainer>
        <p className="text-muted-foreground text-xs">
          The y-axis doesn’t start at zero, to show month-to-month change.
        </p>
        <details className="text-sm">
          <summary className="w-fit cursor-pointer rounded-md text-brand-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            View as table
          </summary>
          <Table className="mt-2">
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Participants</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {PARTICIPANT_GROWTH.map((row) => (
                <TableRow key={row.month}>
                  <TableCell>{row.month} 2026</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCount(row.participants)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </details>
      </CardContent>
    </Card>
  );
}

import type { ReactNode } from "react";

import Link from "next/link";

import { ChevronRight, Inbox } from "lucide-react";

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface WorkQueueItem {
  readonly id: string;
  /** Omit until the destination page exists; the row then renders without a link. */
  readonly href?: string;
  readonly title: string;
  /** Reference shown in mono-width digits, e.g. a claim ID. */
  readonly reference?: string;
  /** Status and priority badges. */
  readonly badges?: ReactNode;
  /** Secondary line: participant, type, cover. */
  readonly detail?: ReactNode;
  /** Right-aligned figure, usually money. */
  readonly amount?: string;
  readonly age?: { readonly days: number; readonly slaDays: number };
  /** Who must act next, e.g. "You", "Finance", "Participant". */
  readonly nextActor?: string;
  /** Inline action (button). Rendered outside the row link so both stay keyboard reachable. */
  readonly action?: ReactNode;
}

interface WorkQueueProps {
  readonly title: string;
  readonly description?: ReactNode;
  readonly headerAction?: ReactNode;
  /** Filters or tabs shown between the header and the list. */
  readonly toolbar?: ReactNode;
  /** Selected tab when `toolbar` holds tabs: makes the list that tab’s panel. Needs a `Tabs` around the queue. */
  readonly tabPanel?: string;
  readonly items: readonly WorkQueueItem[];
  readonly empty: { readonly title: string; readonly description: string; readonly action?: ReactNode };
  readonly footer?: ReactNode;
  readonly className?: string;
}

function AgeLabel({ days, slaDays }: { readonly days: number; readonly slaDays: number }) {
  const over = days > slaDays;
  return (
    <span
      className={cn("tabular-nums", over ? "font-medium text-rose-700 dark:text-rose-300" : "text-muted-foreground")}
    >
      {days}d open
      <span className="sr-only">
        {over ? `, over the ${slaDays}-day target` : `, within the ${slaDays}-day target`}
      </span>
      {over ? <span aria-hidden="true"> · over {slaDays}d</span> : null}
    </span>
  );
}

export function WorkQueue({
  title,
  description,
  headerAction,
  toolbar,
  tabPanel,
  items,
  empty,
  footer,
  className,
}: WorkQueueProps) {
  const list =
    items.length === 0 ? (
      <Empty className="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Inbox aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>{empty.title}</EmptyTitle>
          <EmptyDescription>{empty.description}</EmptyDescription>
        </EmptyHeader>
        {empty.action ? <EmptyContent>{empty.action}</EmptyContent> : null}
      </Empty>
    ) : (
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li
            key={item.id}
            className="group relative flex flex-col gap-3 px-4 py-3 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                {item.href ? (
                  <Link
                    href={item.href}
                    prefetch={false}
                    className="truncate font-medium outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
                  >
                    {item.title}
                  </Link>
                ) : (
                  <span className="truncate font-medium">{item.title}</span>
                )}
                {item.reference ? (
                  <span className="font-mono text-muted-foreground text-xs tabular-nums">{item.reference}</span>
                ) : null}
                {item.badges}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                {item.detail ? <span className="text-muted-foreground">{item.detail}</span> : null}
                {item.age ? <AgeLabel days={item.age.days} slaDays={item.age.slaDays} /> : null}
                {item.nextActor ? (
                  <span className="text-muted-foreground">
                    Next: <span className="font-medium text-foreground">{item.nextActor}</span>
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 sm:justify-end">
              {item.amount ? (
                <span className="font-medium tabular-nums sm:min-w-24 sm:text-right">{item.amount}</span>
              ) : null}
              {item.action ? <div className="relative z-10">{item.action}</div> : null}
              {!item.action && item.href ? (
                <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    );

  return (
    <Card className={cn("gap-0 py-0", className)}>
      <CardHeader className="border-b py-4">
        <CardTitle role="heading" aria-level={2} className="font-semibold">
          {title}
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        {headerAction ? <CardAction>{headerAction}</CardAction> : null}
      </CardHeader>

      {toolbar ? <div className="border-b px-4 py-2">{toolbar}</div> : null}

      <CardContent className="px-0">
        {tabPanel === undefined ? (
          list
        ) : (
          <TabsContent
            value={tabPanel}
            className="focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
          >
            {list}
          </TabsContent>
        )}
      </CardContent>

      {footer ? <div className="border-t px-4 py-3 text-sm">{footer}</div> : null}
    </Card>
  );
}

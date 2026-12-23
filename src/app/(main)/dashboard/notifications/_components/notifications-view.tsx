"use client";

import Link from "next/link";

import { CheckCheck, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAction } from "@/hooks/use-action";
import { useNotificationState } from "@/hooks/use-takaful";
import { useUrlState } from "@/hooks/use-url-state";
import { HANDLER_NOTIFICATIONS, type NotificationItem } from "@/lib/takaful/notifications-data";
import { dismissNotification, markNotificationsRead } from "@/lib/takaful/records-store";
import { cn } from "@/lib/utils";
import { useRole } from "@/stores/role/role-provider";

import { NOTIFICATION_TONE, NOTIFICATION_TYPE_LABEL, notificationHref } from "../../_components/notification-utils";
import { PageHeader } from "../../_components/page-header";
import { isInteractiveTarget, useRowNavigate } from "../../_components/row-click";

const URL_DEFAULTS = { type: "all" };

export function NotificationsView() {
  const { role } = useRole();
  const state = useNotificationState();
  const { values, set } = useUrlState(URL_DEFAULTS);
  const rowNavigate = useRowNavigate();
  const { run } = useAction();

  const items = HANDLER_NOTIFICATIONS.filter((n) => !state.dismissed.includes(n.id)).map((n) => ({
    ...n,
    read: n.read || state.read.includes(n.id),
  }));
  const types = [...new Set(items.map((n) => n.type))];
  const shown = items.filter((n) => values.type === "all" || n.type === values.type);
  const unread = items.filter((n) => !n.read);

  const markRead = (n: NotificationItem) => run(() => markNotificationsRead([n.id]), "Marked as read.");

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Notifications"
        description={`${unread.length} unread · read and dismissed state is saved in this browser`}
        actions={
          <Button
            variant="outline"
            disabled={unread.length === 0}
            onClick={() => run(() => markNotificationsRead(unread.map((n) => n.id)), "All marked as read.")}
          >
            <CheckCheck aria-hidden="true" />
            Mark all as read
          </Button>
        }
      />

      <Tabs value={values.type} onValueChange={(type) => set({ type })} className="gap-4 md:gap-6">
        <TabsList variant="line" className="w-full justify-start overflow-x-auto [scrollbar-width:none]">
          <TabsTrigger value="all" className="flex-none">
            All <span className="text-muted-foreground tabular-nums">{items.length}</span>
          </TabsTrigger>
          {types.map((t) => (
            <TabsTrigger key={t} value={t} className="flex-none">
              {NOTIFICATION_TYPE_LABEL[t]}{" "}
              <span className="text-muted-foreground tabular-nums">{items.filter((n) => n.type === t).length}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent
          value={values.type}
          className="rounded-xl focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
        >
          <Card className="gap-0 py-0">
            {shown.length === 0 ? (
              <Empty className="py-12">
                <EmptyHeader>
                  <EmptyTitle>You’re all caught up</EmptyTitle>
                  <EmptyDescription>No notifications in this view.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="divide-y">
                {shown.map((n) => {
                  const Icon = n.icon;
                  const href = notificationHref(n, role);
                  return (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: the row click only repeats the title link, which keyboards can reach
                    <li
                      key={n.id}
                      className={cn("flex gap-3 px-4 py-4", href && "cursor-pointer")}
                      onClick={
                        href
                          ? (event) => {
                              if (isInteractiveTarget(event)) return;
                              markNotificationsRead([n.id]);
                              rowNavigate(href)(event);
                            }
                          : undefined
                      }
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md",
                          NOTIFICATION_TONE[n.type],
                        )}
                      >
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {href ? (
                            <Link
                              href={href}
                              onClick={() => markNotificationsRead([n.id])}
                              className={cn("text-sm underline-offset-4 hover:underline", !n.read && "font-semibold")}
                            >
                              {n.title}
                            </Link>
                          ) : (
                            <span className={cn("text-sm", !n.read && "font-semibold")}>{n.title}</span>
                          )}
                          {!n.read ? (
                            <span className="rounded-md bg-primary/15 px-1.5 text-foreground text-xs">Unread</span>
                          ) : null}
                        </div>
                        <p className="text-muted-foreground text-sm">{n.body}</p>
                        <p className="text-muted-foreground text-xs">{n.time}</p>
                      </div>
                      <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-start">
                        {!n.read ? (
                          <Button size="sm" variant="ghost" className="h-10 md:h-7" onClick={() => markRead(n)}>
                            Mark read
                          </Button>
                        ) : null}
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-10 md:size-7"
                          aria-label={`Dismiss: ${n.title}`}
                          onClick={() => run(() => dismissNotification(n.id), "Notification dismissed.")}
                        >
                          <X aria-hidden="true" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

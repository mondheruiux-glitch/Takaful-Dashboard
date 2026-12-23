"use client";

import Link from "next/link";

import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAction } from "@/hooks/use-action";
import { useNotificationState } from "@/hooks/use-takaful";
import { HANDLER_NOTIFICATIONS } from "@/lib/takaful/notifications-data";
import { markNotificationsRead } from "@/lib/takaful/records-store";
import { cn } from "@/lib/utils";
import { useRole } from "@/stores/role/role-provider";

import { NOTIFICATION_TONE, notificationHref } from "../notification-utils";

const SHOWN = 6;

/** Header bell. Read and dismissed state is shared with the Notifications page and saved in this browser. */
export function NotificationsMenu() {
  const { role } = useRole();
  const state = useNotificationState();
  const { run } = useAction();
  const items = HANDLER_NOTIFICATIONS.filter((n) => !state.dismissed.includes(n.id)).map((n) => ({
    ...n,
    read: n.read || state.read.includes(n.id),
  }));
  const unread = items.filter((n) => !n.read);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative size-10 md:size-8"
          aria-label={unread.length > 0 ? `Notifications, ${unread.length} unread` : "Notifications"}
        >
          <Bell aria-hidden="true" />
          {unread.length > 0 ? (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-semibold text-[10px] text-primary-foreground tabular-nums"
            >
              {unread.length}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <h2 className="font-semibold text-sm">Notifications</h2>
          <Button
            variant="ghost"
            size="sm"
            disabled={unread.length === 0}
            onClick={() => run(() => markNotificationsRead(unread.map((n) => n.id)), "All marked as read.")}
          >
            Mark all as read
          </Button>
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center text-muted-foreground text-sm">You’re all caught up.</p>
        ) : (
          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {items.slice(0, SHOWN).map((n) => {
              const Icon = n.icon;
              const href = notificationHref(n, role);
              const body = (
                <>
                  <span
                    className={cn(
                      "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
                      NOTIFICATION_TONE[n.type],
                    )}
                  >
                    <Icon aria-hidden="true" className="size-3.5" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-center gap-2">
                      <span className={cn("text-sm", !n.read && "font-semibold")}>{n.title}</span>
                      {!n.read ? <span className="sr-only">(unread)</span> : null}
                      {!n.read ? (
                        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary" />
                      ) : null}
                    </span>
                    <span className="text-muted-foreground text-xs">{n.body}</span>
                    <span className="text-muted-foreground text-xs">{n.time}</span>
                  </span>
                </>
              );
              return (
                <li key={n.id}>
                  {href ? (
                    <Link
                      href={href}
                      onClick={() => run(() => markNotificationsRead([n.id]), "")}
                      className="flex gap-3 px-4 py-3 outline-none hover:bg-muted/50 focus-visible:bg-muted"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="flex gap-3 px-4 py-3">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <div className="border-t px-4 py-2 text-sm">
          <Link href="/dashboard/notifications" className="text-brand-text underline-offset-4 hover:underline">
            View all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

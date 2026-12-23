"use client";

import Image from "next/image";
import Link from "next/link";

import { useShallow } from "zustand/react/shallow";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { APP_CONFIG } from "@/config/app-config";
import { useNavCounts } from "@/hooks/use-nav-counts";
import { navForRole } from "@/navigation/sidebar/routes";
import type { NavGroup } from "@/navigation/sidebar/sidebar-items";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";
import { useRole } from "@/stores/role/role-provider";

import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { sidebarVariant, sidebarCollapsible, isSynced } = usePreferencesStore(
    useShallow((s) => ({
      sidebarVariant: s.values.sidebar_variant,
      sidebarCollapsible: s.values.sidebar_collapsible,
      isSynced: s.isSynced,
    })),
  );

  const { role } = useRole();
  const counts = useNavCounts();
  const groups: NavGroup[] = navForRole(role).map((group) => ({
    id: group.label,
    label: group.label,
    items: group.items.map((item) => ({
      id: item.id,
      title: item.title,
      url: item.url,
      icon: item.icon,
      badge: item.badge ? counts[item.badge] : undefined,
    })),
  }));

  const variant = isSynced ? sidebarVariant : props.variant;
  const collapsible = isSynced ? sidebarCollapsible : props.collapsible;

  return (
    <Sidebar {...props} variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip={APP_CONFIG.name}>
              <Link prefetch={false} href="/dashboard" aria-label={`${APP_CONFIG.name} ${APP_CONFIG.product} home`}>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <Image
                    src="/brand/logo-dark.png"
                    alt=""
                    width={92}
                    height={24}
                    className="h-6 w-auto max-w-none dark:hidden"
                    priority
                  />
                  <Image
                    src="/brand/logo-light.png"
                    alt=""
                    width={92}
                    height={24}
                    className="hidden h-6 w-auto max-w-none dark:block"
                    priority
                  />
                  <span className="truncate text-muted-foreground text-xs group-data-[collapsible=icon]:hidden">
                    {APP_CONFIG.product}
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={groups} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}

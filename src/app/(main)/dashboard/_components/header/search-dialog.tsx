"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { FileText, Search, Shield, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useClaims, useParticipants } from "@/hooks/use-takaful";
import { CERTIFICATES } from "@/lib/takaful/mock-data";
import { canAccessRoute, navForRole, type RouteId, routeById } from "@/navigation/sidebar/routes";
import { useRole } from "@/stores/role/role-provider";

interface SearchResult {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly url: string;
  readonly keywords: string;
}

const MAX_RECORDS = 8;

export function SearchDialog() {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const router = useRouter();
  const { role } = useRole();
  const claims = useClaims();
  const participants = useParticipants();

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleOpenChange = (value: boolean) => {
    setOpen(value);
    if (!value) setQuery("");
  };

  const go = (url: string) => {
    handleOpenChange(false);
    router.push(url);
  };

  const pages = navForRole(role).flatMap((group) => group.items);

  // Records are searchable only once their detail page is built and this role can open it.
  const recordRouteOpen = (id: RouteId) => {
    const route = routeById(id);
    return route.built && canAccessRoute(role, route);
  };

  const claimResults: SearchResult[] = recordRouteOpen("claim-detail")
    ? claims.map((c) => ({
        id: c.id,
        label: `${c.id} · ${c.participantName}`,
        hint: `${c.type} · ${c.status}`,
        url: `/dashboard/claims/${c.id}`,
        keywords: `${c.id} ${c.participantName} ${c.type} ${c.status}`,
      }))
    : [];
  const participantResults: SearchResult[] = recordRouteOpen("participant-detail")
    ? participants.map((p) => ({
        id: p.id,
        label: p.name,
        hint: p.id,
        url: `/dashboard/participants/${p.id}`,
        keywords: `${p.id} ${p.name} ${p.email}`,
      }))
    : [];
  const certificateResults: SearchResult[] = recordRouteOpen("certificate-detail")
    ? CERTIFICATES.map((c) => ({
        id: c.id,
        label: `${c.id} · ${c.participantName}`,
        hint: c.propertyAddress,
        url: `/dashboard/certificates/${c.id}`,
        keywords: `${c.id} ${c.participantName} ${c.propertyAddress}`,
      }))
    : [];

  const hasRecords = claimResults.length + participantResults.length + certificateResults.length > 0;
  const showRecords = query.trim().length > 0;

  const needle = query.trim().toLowerCase();
  const renderRecords = (heading: string, Icon: typeof FileText, all: SearchResult[]) => {
    const results = all.filter((r) => r.keywords.toLowerCase().includes(needle)).slice(0, MAX_RECORDS);
    return results.length > 0 ? (
      <CommandGroup heading={heading}>
        {results.map((r) => (
          <CommandItem key={r.id} value={`${heading} ${r.keywords}`} onSelect={() => go(r.url)}>
            <Icon aria-hidden="true" />
            <span className="truncate">{r.label}</span>
            {r.hint ? <span className="ml-auto truncate text-muted-foreground text-xs">{r.hint}</span> : null}
          </CommandItem>
        ))}
      </CommandGroup>
    ) : null;
  };

  return (
    <>
      <Button
        onClick={() => handleOpenChange(true)}
        variant="link"
        aria-label="Search"
        className="h-10 px-0! font-normal text-muted-foreground hover:no-underline md:h-8"
      >
        <Search data-icon="inline-start" aria-hidden="true" />
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-medium text-[10px] sm:inline-flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={handleOpenChange}>
        <Command>
          <CommandInput
            placeholder={hasRecords ? "Search pages, claims, participants…" : "Search pages…"}
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>No results. Try a claim ID, a name or a page.</CommandEmpty>
            <CommandGroup heading="Pages">
              {pages.map((page) => (
                <CommandItem key={page.id} value={`Pages ${page.title}`} onSelect={() => go(page.url)}>
                  {page.icon ? <page.icon aria-hidden="true" /> : null}
                  <span>{page.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            {showRecords ? (
              <>
                {renderRecords("Claims", FileText, claimResults)}
                {renderRecords("Participants", User, participantResults)}
                {renderRecords("Certificates", Shield, certificateResults)}
              </>
            ) : null}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

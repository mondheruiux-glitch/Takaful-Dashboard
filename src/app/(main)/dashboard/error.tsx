"use client";

import { useEffect } from "react";

import Link from "next/link";

import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

/** Dashboard error boundary: explains what happened and offers a retry, without losing the shell. */
export default function DashboardError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Empty className="min-h-[50vh]" role="alert">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <AlertTriangle aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>
          <h1>This page couldn’t load</h1>
        </EmptyTitle>
        <EmptyDescription>
          Something went wrong while showing this page. Your saved work in this browser hasn’t been changed.
          {error.digest ? ` Reference: ${error.digest}.` : ""}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row justify-center">
        <Button onClick={() => retry()}>Try again</Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">Back to overview</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

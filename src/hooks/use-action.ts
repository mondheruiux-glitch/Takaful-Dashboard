"use client";

import { useCallback, useState } from "react";

import { toast } from "sonner";

import { StorageWriteError } from "@/lib/takaful/storage";

type Result<T> = { ok: true; value?: T; reference?: string } | { ok: false; reason: string };

/**
 * Runs a store mutation and reports the outcome.
 * - Success toast only after the save worked.
 * - Rule refusals and failed saves return the message so forms can keep the user's input and show it inline.
 */
export function useAction() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    <T>(fn: () => Result<T>, success: string | ((result: Result<T> & { ok: true }) => string)): boolean => {
      setPending(true);
      setError(null);
      try {
        const result = fn();
        if (!result.ok) {
          setError(result.reason);
          return false;
        }
        const message = typeof success === "function" ? success(result) : success;
        // An empty message means "save quietly" (e.g. marking a notification read while opening it).
        if (message) toast.success(message);
        return true;
      } catch (e) {
        const message =
          e instanceof StorageWriteError
            ? `${e.message} Nothing was changed. Try again.`
            : "Something went wrong. Nothing was changed. Try again.";
        setError(message);
        toast.error(message);
        return false;
      } finally {
        setPending(false);
      }
    },
    [],
  );

  return { run, pending, error, clearError: () => setError(null) };
}

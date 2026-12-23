"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** True when the person has asked for less motion. Used to switch off chart animation. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore<boolean>(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

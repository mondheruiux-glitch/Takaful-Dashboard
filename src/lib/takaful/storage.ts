/**
 * Safe localStorage layer for the Takaful demo stores.
 *
 * - Reads never throw and never write: corrupt or missing JSON falls back to a default.
 * - Writes throw StorageWriteError so callers can keep the user's input and offer a retry.
 * - Changes are announced in the same tab (CustomEvent) and picked up from other tabs (`storage` event).
 * - `createSyncedSource` produces cached snapshots for React's useSyncExternalStore.
 */

export class StorageWriteError extends Error {
  readonly key: string;

  constructor(key: string, cause: unknown) {
    super(`Couldn't save changes (${key}). Your browser storage may be full or blocked.`);
    this.name = "StorageWriteError";
    this.key = key;
    this.cause = cause;
  }
}

export const isBrowser = () => typeof window !== "undefined";

export function readRaw(key: string): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Parse JSON safely. `validate` narrows the parsed value; anything invalid returns `fallback`. */
export function parseJSON<T>(raw: string | null, validate: (value: unknown) => value is T, fallback: T): T {
  if (raw === null) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    return validate(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function readJSON<T>(key: string, validate: (value: unknown) => value is T, fallback: T): T {
  return parseJSON(readRaw(key), validate, fallback);
}

/** Write JSON and announce the change. Throws StorageWriteError on failure. */
export function writeJSON(key: string, value: unknown, event?: { name: string; detail?: unknown }): void {
  if (!isBrowser()) throw new StorageWriteError(key, new Error("No browser storage available"));
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (cause) {
    throw new StorageWriteError(key, cause);
  }
  if (event) window.dispatchEvent(new CustomEvent(event.name, { detail: event.detail ?? value }));
}

export function removeKey(key: string, event?: { name: string; detail?: unknown }): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(key);
  } catch (cause) {
    throw new StorageWriteError(key, cause);
  }
  if (event) window.dispatchEvent(new CustomEvent(event.name, { detail: event.detail }));
}

/** Listen for same-tab events and cross-tab storage changes of the given keys. Returns an unsubscribe. */
export function subscribeToKeys(keys: readonly string[], events: readonly string[], onChange: () => void) {
  if (!isBrowser()) return () => undefined;
  const onStorage = (e: StorageEvent) => {
    // `key === null` means storage was cleared.
    if (e.key === null || keys.includes(e.key)) onChange();
  };
  window.addEventListener("storage", onStorage);
  for (const name of events) window.addEventListener(name, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    for (const name of events) window.removeEventListener(name, onChange);
  };
}

/** Type guards shared by the stores. */
export const isArray = (value: unknown): value is unknown[] => Array.isArray(value);
export const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((v) => typeof v === "string");
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export interface SyncedSource<T> {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => T;
  getServerSnapshot: () => T;
}

/**
 * A derived value over one or more storage keys, cached by the raw strings it was built from,
 * so useSyncExternalStore gets a stable reference until the underlying storage actually changes.
 */
export function createSyncedSource<T>(options: {
  keys: readonly string[];
  events: readonly string[];
  /** Build the value from the current raw strings (same order as `keys`). Must not write. */
  build: (raws: (string | null)[]) => T;
}): SyncedSource<T> {
  let cacheKey: string | undefined;
  let cacheValue: T;
  let serverValue: T | undefined;

  const getSnapshot = () => {
    const raws = options.keys.map(readRaw);
    const nextKey = JSON.stringify(raws);
    if (nextKey !== cacheKey) {
      cacheKey = nextKey;
      cacheValue = options.build(raws);
    }
    return cacheValue;
  };

  const getServerSnapshot = () => {
    serverValue ??= options.build(options.keys.map(() => null));
    return serverValue;
  };

  return {
    subscribe: (onChange) => subscribeToKeys(options.keys, options.events, onChange),
    getSnapshot,
    getServerSnapshot,
  };
}

"use client";

import { useCallback, useSyncExternalStore } from "react";
import { lessons } from "@/content/catalog";
import { applyEvent, emptyProgress, isProgress, mergeProgress, type Progress, type ProgressEvent } from "./progress";

import { account, claim, PROGRESS as KEY } from "./sync";

const listeners = new Set<() => void>();
let cache: Progress | null = null;

function read(): Progress {
  if (cache) return cache;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    cache = isProgress(parsed) ? parsed : emptyProgress;
  } catch {
    cache = emptyProgress;
  }
  return cache;
}

function write(next: Progress) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked; progress then lasts until the tab closes.
  }
  listeners.forEach((l) => l());
}

export type SyncState = { status: "local" | "synced" | "error"; email?: string; reason?: "expired" | "unavailable" };
let sync: SyncState = { status: "local" };
const local: SyncState = { status: "local" };
let queue = Promise.resolve();

/** Runs one at a time, merging so that answers given during a request are kept. */
export function syncProgress() {
  return (queue = queue.then(async () => {
    try {
      const me = await account();
      if (!me.email) sync = me.sessionExpired ? { status: "error", reason: "expired" } : local;
      else {
        claim(me.email);
        const res = (await account({ action: "progress", progress: read() })) as unknown as { progress: Progress };
        write(mergeProgress(read(), res.progress, Object.keys(lessons)));
        sync = { status: "synced", email: me.email };
      }
    } catch {
      sync = { status: "error", reason: "unavailable" };
    }
    listeners.forEach((l) => l());
  }));
}

if (typeof window !== "undefined") window.addEventListener("plotline:forget", () => { cache = null; sync = local; listeners.forEach((l) => l()); });
let started = false;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) { started = true; void syncProgress(); }
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProgress() {
  // null on the server and during hydration, so pages never flash a false "nothing yet".
  const progress = useSyncExternalStore<Progress | null>(subscribe, read, () => null);
  const record = useCallback((lessonId: string, event: ProgressEvent) => {
    write(applyEvent(read(), lessonId, event));
    void syncProgress();
  }, []);
  const reset = useCallback(() => { write(sync.status === "local" ? emptyProgress : { ...emptyProgress, resetAt: Date.now() }); void syncProgress(); }, []);
  const syncState = useSyncExternalStore(subscribe, () => sync, () => local);
  return { progress, record, reset, sync: syncState };
}

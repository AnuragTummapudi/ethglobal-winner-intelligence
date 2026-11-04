"use client";

import { useCallback, useSyncExternalStore } from "react";

// Shortlist (bookmarks) + compare selection, persisted per browser in localStorage.
const KEY = "wi.shortlist.v1";
const CMP = "wi.compare.v1";
const listeners = new Set<() => void>();
const EMPTY: string[] = [];
const cache: Record<string, { raw: string | null; val: string[] }> = {};

function read(key: string): string[] {
  if (typeof window === "undefined") return EMPTY;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {}
  const c = cache[key];
  if (c && c.raw === raw) return c.val;
  let val: string[] = EMPTY;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    val = Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : EMPTY;
  } catch {}
  cache[key] = { raw, val };
  return val;
}

function write(key: string, v: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => (e.key === KEY || e.key === CMP) && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useShortlist() {
  const ids = useSyncExternalStore(subscribe, () => read(KEY), () => EMPTY);
  const compare = useSyncExternalStore(subscribe, () => read(CMP), () => EMPTY);
  const toggle = useCallback((id: string) => {
    const cur = read(KEY);
    write(KEY, cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur]);
  }, []);
  const toggleCompare = useCallback((id: string) => {
    const cur = read(CMP);
    if (cur.includes(id)) write(CMP, cur.filter((x) => x !== id));
    else write(CMP, [...cur, id].slice(-3));
  }, []);
  const clearCompare = useCallback(() => write(CMP, []), []);
  return { ids, has: (id: string) => ids.includes(id), toggle, compare, inCompare: (id: string) => compare.includes(id), toggleCompare, clearCompare };
}

"use client";
import { useEffect, useState } from "react";

/** Where the PHP API lives. Same site in production ("/api"); override for local testing. */
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || "/api").replace(/\/$/, "");

/** GET a public endpoint. Returns null when the API is unreachable, so pages keep working on built-in content. */
export async function apiGet<T>(path: string): Promise<T | null> {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(`${API_BASE}${path}`, { signal: ctl.signal, headers: { Accept: "application/json" } });
    clearTimeout(timer);
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Shows `initial` (the content built into the site) immediately, then swaps in the latest
 * version from the database once it arrives. If the API cannot be reached, the built-in content stays.
 */
export function useLive<T, R>(path: string, initial: T, pick: (json: R) => T): T {
  const [data, setData] = useState<T>(initial);
  useEffect(() => {
    let alive = true;
    apiGet<R>(path).then((j) => { if (alive && j) { try { setData(pick(j)); } catch { /* keep built-in content */ } } });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  return data;
}

/** Fire-and-forget visit counter: anonymous, no cookies. */
export function trackView(path: string) {
  try {
    const body = JSON.stringify({ path, referrer: document.referrer ? new URL(document.referrer).hostname : "" });
    if (navigator.sendBeacon) navigator.sendBeacon(`${API_BASE}/public/track`, new Blob([body], { type: "application/json" }));
    else fetch(`${API_BASE}/public/track`, { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
  } catch { /* never block the page */ }
}

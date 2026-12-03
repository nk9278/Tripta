"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackView } from "@/lib/api";

/** Counts a page view for the admin dashboard. Anonymous, no cookies, skips the admin itself. */
export default function Analytics() {
  const pathname = usePathname();
  const last = useRef("");
  useEffect(() => {
    if (!pathname || last.current === pathname) return;
    last.current = pathname;
    // the site is served from /en internally; visitors see clean addresses without it
    const clean = pathname.replace(/^\/en(?=\/|$)/, "") || "/";
    trackView(clean.endsWith("/") ? clean : clean + "/");
  }, [pathname]);
  return null;
}

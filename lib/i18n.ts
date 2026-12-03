/**
 * Language settings, in one place.
 * English only. To add a language later, add it to LOCALES and LOCALE_INFO.
 */
export const LOCALES = ["en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_INFO: Record<Locale, { label: string; short: string; name: string; htmlLang: string; ogLocale: string }> = {
  en: { label: "EN", short: "EN", name: "English", htmlLang: "en-IN", ogLocale: "en_IN" },
};

export const isLocale = (v: string | undefined | null): v is Locale => !!v && (LOCALES as readonly string[]).includes(v);

/** "/about/" in Hindi becomes "/hi/about/". English has no prefix. */
export function localePath(locale: Locale, path: string): string {
  if (!path.startsWith("/")) return path;
  if (locale === DEFAULT_LOCALE) return path;
  return path === "/" ? `/${locale}/` : `/${locale}${path}`;
}

/** Remove a leading language segment: "/hi/about/" becomes "/about/". */
export function stripLocale(pathname: string): string {
  const m = pathname.match(/^\/(en)(\/.*)?$/);
  return m ? m[2] || "/" : pathname;
}

/** Alternate-language links for Google (hreflang), including x-default. */
export function alternates(path: string, siteUrl = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of LOCALES) out[LOCALE_INFO[l].htmlLang.split("-")[0]] = `${siteUrl}${localePath(l, path)}`;
  out["x-default"] = `${siteUrl}${localePath(DEFAULT_LOCALE, path)}`;
  return out;
}

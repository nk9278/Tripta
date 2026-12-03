import { notFound } from "next/navigation";
import { LOCALES } from "@/lib/i18n";

/** Any unknown path under a language shows the localised not-found page. */
export const dynamicParams = false;
// The static export needs one concrete path; /404/ doubles as the page Apache shows for missing addresses.
export const generateStaticParams = () => LOCALES.map((locale) => ({ locale, rest: ["404"] }));
export default function CatchAll() {
  notFound();
}

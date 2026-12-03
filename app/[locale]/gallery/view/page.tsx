import type { Metadata } from "next";
import { EventView } from "@/components/LiveBlocks";
import { LOCALES } from "@/lib/i18n";

/** Opens any event that exists only in the database. The address stays /gallery/<slug>/ (see public/.htaccess). */
export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));
export const metadata: Metadata = { title: "Event" };
export default function EventViewPage() { return <EventView />; }

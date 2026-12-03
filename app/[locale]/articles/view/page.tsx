import type { Metadata } from "next";
import { ArticleView } from "@/components/LiveBlocks";
import { LOCALES } from "@/lib/i18n";

/** Opens any article that exists only in the database. The address stays /articles/<slug>/ (see public/.htaccess). */
export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));
export const metadata: Metadata = { title: "Article", robots: { index: true, follow: true } };
export default function ArticleViewPage() { return <ArticleView />; }

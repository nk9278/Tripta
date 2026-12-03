import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import PageHero from "@/components/PageHero";
import { GalleryLive } from "@/components/LiveBlocks";
import { getEvents } from "@/lib/content";
import { getProfile } from "@/lib";
import { localePath, type Locale } from "@/lib/i18n";
import { getT } from "@/lib/messages";
import { pageMeta } from "@/lib/seo";

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const locale = params.locale as Locale;
  const t = getT(locale);
  return pageMeta(locale, "/gallery/", { title: t("Gallery and events"), description: t("Photos from workshops, school visits and talks.") });
}

export default function Gallery({ params }: { params: { locale: string } }) {
  const locale = params.locale as Locale;
  const t = getT(locale);
  const P = getProfile(locale);
  const events = getEvents(locale);
  const photos = events.flatMap((e) => e.photos.map((p) => ({ image: p.image, caption: p.caption, event: e.title })));
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ImageGallery", name: t("Events and gallery"), url: `${P.site.url}${localePath(locale, "/gallery/")}`, image: photos.slice(0, 20).map((p) => `${P.site.url}${p.image}`) }} />
      <PageHero eyebrow={t("Gallery and events")} title={t("Moments from")} highlight={t("the field.")} sub={t("Workshops, school visits and conversations with educators.")} tint="mint" />
      <GalleryLive initial={events.map((e) => ({ slug: e.slug, title: e.title, date: e.date || null, location: e.location, summary: e.summary, cover: e.cover ?? null, photos: e.photos }))} />
    </>
  );
}

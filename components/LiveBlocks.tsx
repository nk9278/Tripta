"use client";
/**
 * Pieces of the public site that follow the admin panel.
 * Each one renders the content built into the site first (so pages work with no database and show
 * instantly), then replaces it with the latest published version from the database.
 * Links use plain <a> so a page that exists only in the database still opens with a normal page load.
 */
import { useEffect, useState } from "react";
import Img from "@/components/Img";
import FaqList from "@/components/FaqList";
import PhotoGrid from "@/components/PhotoGrid";
import { useT } from "@/components/I18nProvider";
import { ABILITIES, fmtDate } from "@/lib/abilities";
import { API_BASE, useLive } from "@/lib/api";
import { agePhoto } from "@/lib/img";

export type EventLive = { slug: string; title: string; date: string | null; location: string; summary: string; cover: string | null; photos: { image: string; caption?: string }[]; body?: string };
export type PartLive = { slug: string; title: string; excerpt: string };

const pickEvents = (j: { items: EventLive[] }) => j.items;

/* ------------------------------------------------------------------ gallery list */
export function GalleryLive({ initial }: { initial: EventLive[] }) {
  const t = useT();
  const events = useLive<EventLive[], { items: EventLive[] }>("/public/events", initial, pickEvents);
  const photos = events.flatMap((e) => e.photos.map((p) => ({ image: p.image, caption: p.caption, event: e.title })));
  return (
    <>
      <section className="mx-auto max-w-6xl px-6 pb-16">
        {!events.length && <p className="card p-8 text-center text-ink-soft">{t("Photos from our events will appear here soon.")}</p>}
        <ul className="grid gap-6 md:grid-cols-3">
          {events.map((e) => {
            const img = e.cover || e.photos[0]?.image;
            return (
              <li key={e.slug}>
                <a href={`/gallery/${e.slug}/`} className="card card-hover group block h-full overflow-hidden">
                  <div className="aspect-[4/3] overflow-hidden bg-mint-tint">{img && <div className="h-full transition duration-700 group-hover:scale-105"><Img src={img} alt="" sizes="(min-width: 768px) 33vw, 100vw" /></div>}</div>
                  <div className="p-7"><p className="text-xs font-extrabold uppercase tracking-[0.1em] text-saffron-deep">{[fmtDate(e.date), e.location].filter(Boolean).join(" · ") || t("Event")}</p><h2 className="mt-2 text-2xl">{e.title}</h2><p className="mt-2 text-ink-soft">{e.summary}</p><p className="mt-4 text-sm font-extrabold">{e.photos.length ? t("{n} photos", { n: e.photos.length }) : t("Photos coming soon")} →</p></div>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
      {!!photos.length && (
        <section className="bg-paper-2 py-16 md:py-24"><div className="mx-auto max-w-6xl px-6"><h2 className="mb-10 text-3xl md:text-5xl">{t("All")} <span className="hl hl-saffron">{t("photos.")}</span></h2><PhotoGrid photos={photos} /></div></section>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ FAQ */
export function FaqLive({ initial }: { initial: { question: string; answer: string }[] }) {
  const items = useLive<{ question: string; answer: string }[], { items: { question: string; answer: string }[] }>("/public/faqs", initial, (j) => j.items);
  return <FaqList items={items} />;
}

/* ------------------------------------------------------------------ Unseen Curriculum list */
export function UnseenLive({ initial }: { initial: PartLive[] }) {
  const t = useT();
  const parts = useLive<PartLive[], { items: PartLive[] }>("/public/articles?series=unseen-curriculum", initial, (j) => j.items);
  return (
    <>
      <ol className="space-y-5">
        {parts.map((a, i) => (
          <li key={a.slug}>
            <a href={`/articles/${a.slug}/`} className="card card-hover block p-8 md:p-10">
              <span className="chip chip-violet">{t("Part {n}", { n: i + 1 })}</span>
              <h2 className="mt-4 text-2xl md:text-3xl">{a.title}</h2>
              <p className="mt-3 text-lg text-ink-soft">{a.excerpt}</p>
              <span className="link-arrow mt-5">{t("Read this part")} <span aria-hidden>→</span></span>
            </a>
          </li>
        ))}
      </ol>
      {!parts.length && <p className="card p-8 text-center text-ink-soft">{t("More parts will appear here as they are published.")}</p>}
    </>
  );
}

/* ------------------------------------------------------------------ article body (pages built into the site) */
type Article = { slug: string; title: string; excerpt: string; cover: string | null; ability: string; ages: string[]; date: string | null; author: string; readingMinutes: number; body: string };

/** Keeps a built-in article page in step with edits made in the admin. */
export function ArticleBodyLive({ slug, html }: { slug: string; html: string }) {
  const t = useT();
  const [body, setBody] = useState(html);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/public/articles/${encodeURIComponent(slug)}`).then(async (r) => {
      if (!alive) return;
      if (r.status === 404) setGone(true);
      else if (r.ok) { const j = (await r.json()) as Article; if (typeof j.body === "string") setBody(j.body); }
    }).catch(() => { /* offline: keep the built-in text */ });
    return () => { alive = false; };
  }, [slug]);
  if (gone) return <p className="card p-8 text-center text-ink-soft">{t("This article is not available right now.")}</p>;
  return <div className="prose-fy" dangerouslySetInnerHTML={{ __html: body }} />;
}

/* ------------------------------------------------------------------ pages that exist only in the database */
function useSlugFromUrl(prefix: string): string {
  const [slug, setSlug] = useState("");
  useEffect(() => {
    const m = window.location.pathname.match(new RegExp(`/${prefix}/([^/]+)/?$`));
    setSlug(m ? decodeURIComponent(m[1]) : "");
  }, [prefix]);
  return slug;
}

export function ArticleView() {
  const t = useT();
  const slug = useSlugFromUrl("articles");
  const [a, setA] = useState<Article | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  useEffect(() => {
    if (!slug) return;
    fetch(`${API_BASE}/public/articles/${encodeURIComponent(slug)}`).then(async (r) => {
      if (r.ok) { const j = (await r.json()) as Article; setA(j); setState("ok"); document.title = `${j.title} | Tripta Tarunesh`; } else setState("missing");
    }).catch(() => setState("missing"));
  }, [slug]);
  if (state === "loading") return <div className="mx-auto max-w-3xl px-6 py-24 text-center text-ink-soft" role="status">{t("Loading...")}</div>;
  if (state === "missing" || !a) return (
    <div className="mx-auto max-w-3xl px-6 py-24 text-center"><h1 className="text-4xl">{t("This page wandered off.")}</h1><p className="mt-4 text-ink-soft">{t("The page you are looking for may have moved. Here are good places to start.")}</p><a href="/articles/" className="btn btn-primary mt-8 inline-flex">{t("Read articles")}</a></div>
  );
  const ab = ABILITIES[a.ability] ?? ABILITIES["big-ideas"];
  const cover = a.cover || agePhoto(a.ages[0]);
  return (
    <>
      <header className="relative overflow-hidden pb-12 pt-12 md:pt-16">
        <div className="relative mx-auto max-w-3xl px-6">
          <nav aria-label={t("Breadcrumb")} className="text-sm font-bold text-ink-soft"><a href="/articles/" className="hover:underline">{t("Articles")}</a> / {t(ab.label)}</nav>
          <div className="mt-6 flex flex-wrap gap-2"><span className={`chip chip-${ab.tint}`}>{t(ab.label)}</span></div>
          <h1 className="rise mt-5 text-[2.2rem] leading-[1.1] md:text-5xl">{a.title}</h1>
          <p className="mt-6 text-sm font-bold text-ink-soft">{t("By {name}", { name: a.author })}{a.date ? <> · <time dateTime={a.date}>{fmtDate(a.date)}</time></> : null} · {t("{n} min read", { n: a.readingMinutes })}</p>
        </div>
      </header>
      {cover && <div className="mx-auto mb-10 max-w-3xl px-6"><div className="aspect-[16/8] overflow-hidden rounded-card shadow-soft"><Img src={cover} alt="" sizes="(min-width: 768px) 48rem, 100vw" /></div></div>}
      <article className="mx-auto max-w-3xl px-6 pb-16"><div className="prose-fy" dangerouslySetInnerHTML={{ __html: a.body }} /></article>
      <section className="mx-auto max-w-3xl px-6 pb-16">
        <p className="rounded-card bg-sky-tint p-6 text-sm text-ink-soft"><strong className="text-ink">{t("A note.")}</strong> {t("This is about noticing and supporting everyday learning, not medical advice. If you are worried about a child's development, please speak to a paediatrician or another qualified specialist.")}</p>
      </section>
    </>
  );
}

export function EventView() {
  const t = useT();
  const slug = useSlugFromUrl("gallery");
  const [e, setE] = useState<EventLive | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  useEffect(() => {
    if (!slug) return;
    fetch(`${API_BASE}/public/events/${encodeURIComponent(slug)}`).then(async (r) => {
      if (r.ok) { const j = (await r.json()) as EventLive; setE(j); setState("ok"); document.title = `${j.title} | Tripta Tarunesh`; } else setState("missing");
    }).catch(() => setState("missing"));
  }, [slug]);
  if (state === "loading") return <div className="mx-auto max-w-3xl px-6 py-24 text-center text-ink-soft" role="status">{t("Loading...")}</div>;
  if (state === "missing" || !e) return (
    <div className="mx-auto max-w-3xl px-6 py-24 text-center"><h1 className="text-4xl">{t("This page wandered off.")}</h1><a href="/gallery/" className="btn btn-primary mt-8 inline-flex">{t("Gallery")}</a></div>
  );
  return (
    <>
      <header className="relative overflow-hidden pb-12 pt-12 md:pt-16">
        <div className="relative mx-auto max-w-4xl px-6">
          <nav aria-label={t("Breadcrumb")} className="text-sm font-bold text-ink-soft"><a href="/gallery/" className="hover:underline">{t("Gallery")}</a> / {t("Event")}</nav>
          <h1 className="rise mt-5 text-[2.5rem] md:text-6xl">{e.title}</h1>
          {(e.date || e.location) && <p className="mt-4 font-bold text-saffron-deep">{[fmtDate(e.date), e.location].filter(Boolean).join(" · ")}</p>}
          <p className="mt-5 text-xl text-ink-soft">{e.summary}</p>
          {e.body && e.body.trim() && <div className="prose-fy mt-6" dangerouslySetInnerHTML={{ __html: e.body }} />}
        </div>
      </header>
      <section className="mx-auto max-w-6xl px-6 pb-8">
        {e.photos.length ? <PhotoGrid photos={e.photos.map((p) => ({ ...p, event: e.title }))} /> : <p className="text-center text-ink-soft">{t("Photos from this event will appear here soon.")}</p>}
      </section>
    </>
  );
}

/** Story and photos of a built-in event page, kept in step with the admin. */
export function EventBodyLive({ slug, title, html, photos }: { slug: string; title: string; html: string; photos: { image: string; caption?: string }[] }) {
  const t = useT();
  const [state, setState] = useState({ html, photos });
  const [gone, setGone] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/public/events/${encodeURIComponent(slug)}`).then(async (r) => {
      if (!alive) return;
      if (r.status === 404) setGone(true);
      else if (r.ok) { const j = (await r.json()) as EventLive; setState({ html: j.body || "", photos: j.photos }); }
    }).catch(() => { /* offline: keep built-in content */ });
    return () => { alive = false; };
  }, [slug]);
  if (gone) return <section className="mx-auto max-w-3xl px-6 pb-8"><p className="card p-8 text-center text-ink-soft">{t("This page is not available right now.")}</p></section>;
  return (
    <>
      {state.html.trim() && <div className="mx-auto max-w-4xl px-6 pb-8"><div className="prose-fy" dangerouslySetInnerHTML={{ __html: state.html }} /></div>}
      <section className="mx-auto max-w-6xl px-6 pb-8">
        {state.photos.length ? <PhotoGrid photos={state.photos.map((p) => ({ ...p, event: title }))} /> : <p className="text-center text-ink-soft">{t("Photos from this event will appear here soon.")}</p>}
      </section>
    </>
  );
}

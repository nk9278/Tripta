import type { Metadata } from "next";
import Link from "@/components/LocLink";
import CtaBand from "@/components/CtaBand";
import { IconTile } from "@/components/Icon";
import PageHero from "@/components/PageHero";
import Reveal from "@/components/Reveal";
import type { Locale } from "@/lib/i18n";
import { getT } from "@/lib/messages";
import { pageMeta } from "@/lib/seo";

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const locale = params.locale as Locale;
  const t = getT(locale);
  return pageMeta(locale, "/for-educators/", { title: t("For educators"), description: t("Ways of looking at children in the classroom, and resources you can share with families, from Foundation Years First.") });
}

const CARDS = [
  { title: "Look, listen, interpret, document", text: "Describe what a child did before deciding what it means. Our articles each start from one observed moment, a model you can use in staff meetings.", tint: "violet", icon: "eye", href: "/articles/", cta: "Read the articles" },
  { title: "Share with families", text: "Every age guide has one idea to try at home and one thing to look for next. Send the guide for your class's age group to families after a parent meeting.", tint: "coral", icon: "heart", href: "/ages/", cta: "Browse the age guides" },
  { title: "Reflect as a team", text: "The school self-check gives a team ten statements to discuss: relationships, play, language, thinking, and how you see and plan.", tint: "mint", icon: "compass", href: "/self-check/", cta: "Try the self-check" },
  { title: "Bring a workshop to your school", text: "Curriculum, observation and assessment, PlayXploration and family engagement, through Educational Mentoring India.", tint: "sun", icon: "users", href: "/work-with-schools/", cta: "Work with schools" },
];


const CYCLE = [
  { step: "Look", text: "Choose one child or one small group for ten minutes. Put down the clipboard if you can and watch." },
  { step: "Listen", text: "Notice what the child says, and what they say to each other. Write exact words, not summaries." },
  { step: "Interpret", text: "Ask what the child might be working out. Offer two or three possible meanings, and hold them lightly." },
  { step: "Document", text: "Keep a short note, a photo or a sentence. One line is enough if it is specific, dated and about the child." },
  { step: "Plan", text: "Decide one small change: a new material, a question to ask, a corner to open up. Try it, then look again." },
];

const QUESTIONS = [
  { instead: "What is it?", ask: "Tell me about what you made." },
  { instead: "Good job!", ask: "I noticed you tried three different ways. What made you change?" },
  { instead: "Is that right?", ask: "How could we find out?" },
  { instead: "What colour is this?", ask: "What do you notice about it?" },
  { instead: "Share with your friend.", ask: "What could we do so you both get a turn?" },
];

const ROOMS = [
  { title: "Open-ended materials", text: "Blocks, loose parts, clay, fabric, natural objects. Things that can become anything invite longer, deeper play than toys that do one thing." },
  { title: "Uninterrupted time", text: "Children need long stretches, ideally an hour or more, to build, change and return to an idea. Many short activities break thinking up." },
  { title: "Child-height displays", text: "Show children's own work, photographs and words at their eye level. It tells them what the room values." },
  { title: "Outdoor learning", text: "Mud, water, climbing and carrying are maths, science and language practice. Treat outdoor time as teaching time." },
  { title: "Familiar languages", text: "Welcome home languages, songs and stories in the room. Children think best in the language they know best." },
  { title: "Calm corners", text: "A quiet place to rest or be alone is part of the classroom, not a punishment." },
];

const FAMILIES = [
  "Share one observation a week: a photo and a sentence about what a child did, not a grade.",
  "Ask families what children do at home. They hold knowledge teachers do not have.",
  "Explain the why of play. A short note on what children learn from the block corner changes how families see it.",
  "Offer a home idea at each parent meeting, small enough to do that same week.",
  "Invite families in to play, not only to be told. Let them see the learning for themselves.",
];

const STAFF = [
  { time: "5 min", what: "Read one short observation aloud, with no names and no judgement." },
  { time: "5 min", what: "In pairs, say what the child might have been working out. Offer two ideas each." },
  { time: "5 min", what: "Share what you would change in the room or in your questions." },
  { time: "5 min", what: "Each person picks one thing to try this week and one thing to bring back." },
];

export default function Educators({ params }: { params: { locale: string } }) {
  const t = getT(params.locale as Locale);
  return (
    <>
      <PageHero eyebrow={t("For educators")} title={t("Start with what the child")} highlight={t("actually did.")} sub={t("Classroom ways of looking, and resources you can share with families. Each one is small enough to try on Monday morning.")} tint="violet" />
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-6 md:grid-cols-2">
          {CARDS.map((c, i) => (
            <Reveal key={c.title} delay={(i % 2) * 0.08}>
              <div className={`flex h-full flex-col rounded-card p-8 md:p-10 tint-${c.tint}`}>
                <IconTile name={c.icon} tint={c.tint} size="h-14 w-14 bg-white" />
                <h2 className="mt-6 text-2xl md:text-3xl">{t(c.title)}</h2>
                <p className="mt-3 flex-1 text-lg">{t(c.text)}</p>
                <Link href={c.href} className="link-arrow mt-6 self-start">{t(c.cta)} <span aria-hidden>→</span></Link>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-paper-2 py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal><h2 className="text-3xl md:text-5xl">{t("A simple cycle for")} <span className="hl hl-violet">{t("looking closely.")}</span></h2><p className="mt-4 max-w-2xl text-lg text-ink-soft">{t("Five steps you can repeat with any child, in any classroom, without extra paperwork.")}</p></Reveal>
          <ol className="mt-10 grid gap-5 md:grid-cols-5">{CYCLE.map((c, i) => <li key={c.step}><Reveal className="h-full" delay={i * 0.06}><div className="card h-full p-6"><span className="chip chip-violet">{i + 1}</span><h3 className="mt-4 text-xl font-extrabold">{t(c.step)}</h3><p className="mt-2 text-sm text-ink-soft">{t(c.text)}</p></div></Reveal></li>)}</ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <Reveal><h2 className="text-3xl md:text-5xl">{t("Questions that")} <span className="hl hl-saffron">{t("open thinking.")}</span></h2><p className="mt-4 max-w-2xl text-lg text-ink-soft">{t("Small changes in what we say change how long children keep thinking.")}</p></Reveal>
        <div className="mt-10 space-y-4">{QUESTIONS.map((q, i) => <Reveal key={q.instead} delay={(i % 3) * 0.05}><div className="grid gap-4 rounded-card bg-white p-6 shadow-soft md:grid-cols-2 md:p-8"><p className="text-lg"><span className="chip chip-coral mr-3">{t("Instead of")}</span>{t(q.instead)}</p><p className="text-lg font-extrabold"><span className="chip chip-mint mr-3">{t("Try")}</span>{t(q.ask)}</p></div></Reveal>)}</div>
      </section>

      <section className="bg-paper-2 py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal><h2 className="text-3xl md:text-5xl">{t("A room that")} <span className="hl hl-mint">{t("teaches.")}</span></h2><p className="mt-4 max-w-2xl text-lg text-ink-soft">{t("Six things to look at when you walk into your own classroom.")}</p></Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{ROOMS.map((r, i) => <Reveal key={r.title} className="h-full" delay={(i % 3) * 0.06}><div className="card h-full p-7"><h3 className="text-xl font-extrabold">{t(r.title)}</h3><p className="mt-3 text-ink-soft">{t(r.text)}</p></div></Reveal>)}</div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="grid gap-10 md:grid-cols-2">
          <Reveal><div className="h-full rounded-card p-8 md:p-10 tint-coral"><h2 className="text-3xl">{t("Working with families")}</h2><ul className="mt-6 space-y-4 text-lg">{FAMILIES.map((f) => <li key={f} className="flex gap-3"><span aria-hidden className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-coral-deep" />{t(f)}</li>)}</ul></div></Reveal>
          <Reveal delay={0.08}><div className="h-full rounded-card p-8 md:p-10 tint-sun"><h2 className="text-3xl">{t("A 20-minute staff meeting")}</h2><ol className="mt-6 space-y-4 text-lg">{STAFF.map((s) => <li key={s.what} className="flex gap-4"><span className="chip chip-sun shrink-0 self-start">{t(s.time)}</span>{t(s.what)}</li>)}</ol></div></Reveal>
        </div>
        <p className="mt-10 max-w-3xl rounded-card bg-sky-tint p-6 text-sm text-ink-soft"><strong className="text-ink">{t("Connecting to policy.")}</strong> {t("India's National Education Policy 2020 and the National Curriculum Framework for the Foundation Stage describe play-based, activity-based learning for ages three to eight. These practices are one way to put that into your classroom.")}</p>
      </section>

      <CtaBand title={t("Want this in your school?")} text={t("We can look at what children experience in your classrooms and agree one change to try.")} tint="violet" />
    </>
  );
}

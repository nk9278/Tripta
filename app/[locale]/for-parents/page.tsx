import type { Metadata } from "next";
import Link from "@/components/LocLink";
import ContactForm from "@/components/ContactForm";
import PageHero, { ReviewBanner } from "@/components/PageHero";
import Reveal from "@/components/Reveal";
import { ABILITIES, getAges, getArticles } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { getT } from "@/lib/messages";
import { pageMeta } from "@/lib/seo";

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const locale = params.locale as Locale;
  const t = getT(locale);
  return pageMeta(locale, "/for-parents/", { title: t("For parents"), description: t("Everyday moments that show what your child is learning, from birth to eight. Find your child's age and choose one thing to notice and one thing to try.") });
}


const NOTICE = [
  { title: "How they ask for things", text: "Pointing, babbling, a single word or a full request: each is a child learning that communication works. Answer it, then add one word.", tint: "coral" },
  { title: "What they do again and again", text: "Pouring, stacking, switching a light on and off. Repetition is how children test an idea until they trust it.", tint: "violet" },
  { title: "How they get unstuck", text: "Watch before you help. Turning the lid, trying another way or asking for a hand are all signs of thinking.", tint: "sun" },
  { title: "Who they play with", text: "Playing beside, copying, sharing, negotiating. Social skills grow in small steps, and each step is real learning.", tint: "mint" },
  { title: "What they are curious about", text: "Why the moon follows the car, where the water goes. A question is a better sign of learning than a right answer.", tint: "sky" },
  { title: "How they feel when it is hard", text: "Frustration, giving up, trying again. How a child handles a hard moment tells you more than whether they finished.", tint: "saffron" },
];

const ROUTINES = [
  { when: "At mealtime", ideas: ["Let them count the spoons or sort the rotis and fruit.", "Ask them to tell you what they will eat first, and why.", "Let them pour water with a small jug, and accept the spills."] },
  { when: "At bath time", ideas: ["Float and sink: which things stay up?", "Fill and empty cups of different sizes.", "Name body parts, and sing as you wash."] },
  { when: "On the way out", ideas: ["Spot colours, shapes or numbers on the road.", "Let them carry the list and tick things off at the shop.", "Tell the story of what you are about to do, in order."] },
  { when: "At bedtime", ideas: ["Tell a story from your own childhood, in your home language.", "Ask: what was the best part of today?", "Let them choose the book, even if it is the same one again."] },
];

const MYTHS = [
  { myth: "Learning starts when school starts.", truth: "The brain develops fastest in the first years. Talking, holding and playing at home are the curriculum." },
  { myth: "Children need to be taught letters and numbers early.", truth: "Strong language, movement and play give early reading and maths their foundation. Pressure to write early can put children off." },
  { myth: "Play is a break from learning.", truth: "Play is how young children learn: they test ideas, solve problems and try roles safely." },
  { myth: "The home language will confuse them.", truth: "Rich talk in the language you know best helps children learn any other language later." },
  { myth: "Screens are fine as long as the content is educational.", truth: "Live conversation, touch and movement teach more than a screen can. If you use screens, watch together and talk about it." },
];

const FAQS = [
  { q: "How much should I be teaching my child at home?", a: "Less than you think. A few minutes of attention in a moment you already share, such as a meal, a walk or a story, does more than a planned lesson." },
  { q: "My child only wants to play. Is that a problem?", a: "No. For children under eight, play is how thinking, language and friendships grow. Notice what they play, and join in sometimes." },
  { q: "Which language should I speak at home?", a: "The one you are most comfortable in. Children learn language from rich, warm conversation, and a strong first language supports later ones." },
  { q: "How do I know my child is on track?", a: "Our age guides describe what is common, not what is required. Children vary. If something worries you, talk to your paediatrician or a qualified specialist." },
  { q: "What should I look for in a good school?", a: "Children who are busy, talking and choosing. Teachers who get down to child level and ask open questions. Rooms where play and outdoor time are not squeezed out." },
];

export default function Parents({ params }: { params: { locale: string } }) {
  const locale = params.locale as Locale;
  const t = getT(locale);
  const { items: ages, reviewed } = getAges(locale);
  const first = ages[0];
  const arts = getArticles(locale).filter((a) => a.ages.length).slice(0, 3);
  return (
    <>
      <PageHero eyebrow={t("For parents · Birth to eight")} title={t("You are already")} highlight={t("teaching them.")} sub={t("A nappy change, setting out cups or telling a story in the language you speak at home can show you what your child is learning. Find your child's age, then choose one thing to notice and one thing to try.")} image="/photos/kid-rug.webp" tint="coral">
        <Link href="/ages/" className="btn btn-primary">{t("Find your child's age")}</Link>
        <Link href="/articles/" className="link-arrow">{t("Start with a question")} <span aria-hidden>→</span></Link>
      </PageHero>
      <ReviewBanner reviewed={reviewed} />

      {first && (
        <section className="mx-auto max-w-6xl px-6 pb-16">
          <Reveal>
            <div className="grid items-center gap-8 rounded-[2.2rem] tint-coral p-8 md:grid-cols-12 md:p-12">
              <div className="md:col-span-7"><span className="chip chip-coral bg-white">{t("In the first weeks")}</span><h2 className="mt-4 text-3xl md:text-4xl">{first.tryTitle}</h2><p className="mt-4 text-lg">{first.tryText}</p></div>
              <div className="md:col-span-5 md:text-right"><Link href={`/ages/${first.slug}/`} className="btn btn-primary">{t("Open the first-year guide")}</Link></div>
            </div>
          </Reveal>
        </section>
      )}

      <section className="bg-paper-2 py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal><h2 className="text-3xl md:text-5xl">{t("Choose your child's")} <span className="hl hl-violet">{t("age.")}</span></h2><p className="mt-4 max-w-xl text-lg text-ink-soft">{t("Each guide has a familiar moment, one idea to try and something to look for next.")}</p></Reveal>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ages.map((a, i) => <li key={a.slug}><Reveal className="h-full" delay={(i % 4) * 0.06}><Link href={`/ages/${a.slug}/`} className={`card-hover flex h-full min-h-[120px] flex-col justify-between rounded-card p-6 tint-${a.stage}`}><div><p className="text-xl font-extrabold">{a.label}</p><p className="mt-1 text-sm text-ink-soft">{a.short}</p></div><span aria-hidden className="mt-4 font-extrabold">→</span></Link></Reveal></li>)}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <Reveal><h2 className="text-3xl md:text-5xl">{t("Everyday")} <span className="hl hl-saffron">{t("questions.")}</span></h2></Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">{arts.map((a, i) => <Reveal key={a.slug} delay={i * 0.08}><Link href={`/articles/${a.slug}/`} className="card card-hover flex h-full flex-col p-8"><span className={`chip chip-${ABILITIES[a.ability].tint} self-start`}>{t(ABILITIES[a.ability].label)}</span><h3 className="mt-5 text-2xl leading-tight">{a.title}</h3><p className="mt-3 flex-1 text-ink-soft">{a.excerpt}</p></Link></Reveal>)}</div>
        <p className="mt-10 max-w-3xl rounded-card bg-sky-tint p-6 text-sm text-ink-soft"><strong className="text-ink">{t("A note.")}</strong> {t("These guides are about noticing and supporting everyday learning. They are not medical advice. If you are worried about your child's development, please speak to your paediatrician or another qualified specialist.")}</p>
      </section>


      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <Reveal><h2 className="text-3xl md:text-5xl">{t("Six things worth")} <span className="hl hl-coral">{t("noticing.")}</span></h2><p className="mt-4 max-w-2xl text-lg text-ink-soft">{t("You do not need a checklist. These are the everyday moments where learning shows up.")}</p></Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{NOTICE.map((n, i) => <Reveal key={n.title} className="h-full" delay={(i % 3) * 0.06}><div className={`h-full rounded-card p-7 tint-${n.tint}`}><h3 className="text-xl font-extrabold">{t(n.title)}</h3><p className="mt-3 text-ink-soft">{t(n.text)}</p></div></Reveal>)}</div>
      </section>

      <section className="bg-paper-2 py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal><h2 className="text-3xl md:text-5xl">{t("Ten minutes,")} <span className="hl hl-saffron">{t("no materials.")}</span></h2><p className="mt-4 max-w-2xl text-lg text-ink-soft">{t("Ideas that fit into the day you already have.")}</p></Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-2">{ROUTINES.map((r, i) => <Reveal key={r.when} className="h-full" delay={(i % 2) * 0.08}><div className="card h-full p-8"><h3 className="text-2xl">{t(r.when)}</h3><ul className="mt-4 space-y-3 text-ink-soft">{r.ideas.map((x) => <li key={x} className="flex gap-3"><span aria-hidden className="mt-2 h-2 w-2 shrink-0 rounded-full bg-saffron" />{t(x)}</li>)}</ul></div></Reveal>)}</div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <Reveal><h2 className="text-3xl md:text-5xl">{t("Common ideas,")} <span className="hl hl-violet">{t("a closer look.")}</span></h2></Reveal>
        <div className="mt-10 space-y-4">{MYTHS.map((m, i) => <Reveal key={m.myth} delay={(i % 3) * 0.05}><div className="grid gap-4 rounded-card bg-white p-6 shadow-soft md:grid-cols-2 md:p-8"><p className="text-lg font-extrabold"><span className="chip chip-coral mr-3">{t("You may have heard")}</span>{t(m.myth)}</p><p className="text-ink-soft"><span className="chip chip-mint mr-3">{t("What helps")}</span>{t(m.truth)}</p></div></Reveal>)}</div>
      </section>

      <section className="bg-paper-2 py-20 md:py-28">
        <div className="mx-auto max-w-3xl px-6">
          <Reveal><h2 className="text-3xl md:text-5xl">{t("Questions parents")} <span className="hl hl-sky">{t("ask us.")}</span></h2></Reveal>
          <div className="mt-10 divide-y divide-ink/10 rounded-card bg-white px-6 shadow-soft">{FAQS.map((f) => <details key={f.q} className="group py-5"><summary className="cursor-pointer list-none text-lg font-extrabold">{t(f.q)}</summary><p className="mt-3 text-ink-soft">{t(f.a)}</p></details>)}</div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 pb-8">
        <Reveal><div className="card p-8 text-center md:p-12"><h2 className="text-3xl">{t("A letter a month")}</h2><p className="mt-3 text-ink-soft">{t("One familiar moment, one question, one thing to try. In your inbox.")}</p><div className="mx-auto mt-6 max-w-md text-left"><ContactForm variant="subscribe" /></div></div></Reveal>
      </section>
    </>
  );
}

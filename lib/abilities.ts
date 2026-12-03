/** Client-safe shared bits (no file-system access), used by the server loader and by live components. */
export type Tint = "violet" | "coral" | "sky" | "sun" | "mint" | "saffron";

/** Topics used to filter and colour-code the article library. `label` is an English key for t(). */
export const ABILITIES: Record<string, { label: string; tint: Tint }> = {
  "communication-and-language": { label: "Communication and language", tint: "sky" },
  "thinking-and-problem-solving": { label: "Thinking and problem-solving", tint: "violet" },
  "relationships-and-participation": { label: "Relationships and participation", tint: "coral" },
  "attention-and-persistence": { label: "Attention and persistence", tint: "sun" },
  "early-reading-writing-and-maths": { label: "Early reading, writing and maths", tint: "mint" },
  "big-ideas": { label: "Big ideas", tint: "saffron" },
};

export const fmtDate = (iso: string | null | undefined, locale = "en") =>
  iso ? new Date(iso + "T00:00:00").toLocaleDateString(locale === "en" ? "en-IN" : locale, { day: "numeric", month: "long", year: "numeric" }) : "";

import data from "./usa-data.json";

export type UsaStep = { title: string; body: string; status: string };
export type UsaQuote = { label: string; title: string; body: string; hold: string };

export type UsaPage = {
  slug: string;
  name: string;
  heroEyebrow: string;
  heroTitle: string;
  heroBody: string;
  pathEyebrow: string;
  pathTitle: string;
  pathSubtitle: string;
  pathIntro: string;
  steps: UsaStep[];
  quoteEyebrow: string;
  quoteTitle: string;
  quoteSubtitle: string;
  quoteIntro: string;
  quotes: UsaQuote[];
  slotsEyebrow: string;
  slotsTitle: string;
  slotsSubtitle: string;
  slotsIntro: string;
  slotCount: number;
  contactEyebrow: string;
  contactTitle: string;
  contactSubtitle: string;
  contactIntro: string;
};

export const emptyUsaPage = (): UsaPage => ({
  slug: "usa",
  name: "SA–USA pipeline",
  heroEyebrow: "",
  heroTitle: "",
  heroBody: "",
  pathEyebrow: "",
  pathTitle: "",
  pathSubtitle: "",
  pathIntro: "",
  steps: [],
  quoteEyebrow: "",
  quoteTitle: "",
  quoteSubtitle: "",
  quoteIntro: "",
  quotes: [],
  slotsEyebrow: "",
  slotsTitle: "",
  slotsSubtitle: "",
  slotsIntro: "",
  slotCount: 0,
  contactEyebrow: "",
  contactTitle: "",
  contactSubtitle: "",
  contactIntro: "",
});

function str(value: unknown) {
  return typeof value === "string" ? value : "";
}

export function usaCopy(source: Partial<UsaPage> = data as Partial<UsaPage>): UsaPage {
  const base = emptyUsaPage();
  return {
    ...base,
    ...source,
    slug: "usa",
    name: str(source.name) || base.name,
    steps: Array.isArray(source.steps) ? source.steps.map((step) => ({ title: str(step.title), body: str(step.body), status: str(step.status) })) : [],
    quotes: Array.isArray(source.quotes) ? source.quotes.map((card) => ({ label: str(card.label), title: str(card.title), body: str(card.body), hold: str(card.hold) })) : [],
    slotCount: Number.isFinite(Number(source.slotCount)) ? Math.max(0, Math.min(12, Number(source.slotCount))) : 0,
  };
}

export const usa = usaCopy();

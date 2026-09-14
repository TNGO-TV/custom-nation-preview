import { configuratorStepKeys } from "@/lib/sellable-catalogue";
import type { Catalogue, ConfiguratorOption } from "@/lib/content-types";

export const DEFAULT_CONFIGURATOR_TERMS =
  "These terms are a staff-editable placeholder. Custom Nation will confirm availability, pricing and lead times before any order is accepted. Submitting a quote request is not a binding sale.";

const requiredSteps = ["stock", "barrel-brand", "stainless-spec", "trigger", "case"];

type Selection = { optionSlugs: string[]; specFamily: "rimfire" | "centrefire" };
type Cat = Pick<Catalogue, "configuratorGroups" | "configuratorOptions">;

export function validateRifleSelection(selection: Selection, catalogue: Cat) {
  const options = catalogue?.configuratorOptions ?? [];
  const groups = catalogue?.configuratorGroups ?? [];
  if (!groups.length || !options.length) {
    return { ok: false as const, error: "The rifle configurator is not available yet. Please contact Custom Nation.", status: 503 };
  }
  const bySlug = new Map(options.map((o) => [o.slug, o]));
  const unique = [...new Set(selection.optionSlugs)];
  if (unique.length !== selection.optionSlugs.length) {
    return { ok: false as const, error: "Each option can only be selected once.", status: 400 };
  }
  const selected: ConfiguratorOption[] = [];
  for (const slug of unique) {
    const option = bySlug.get(slug);
    if (!option) return { ok: false as const, error: "One of the selected options is no longer available. Refresh and try again.", status: 409 };
    selected.push(option);
  }
  const byStep = Object.fromEntries(configuratorStepKeys.map((key) => [key, [] as ConfiguratorOption[]]));
  for (const option of selected) byStep[option.stepKey].push(option);

  for (const step of requiredSteps) {
    if (step === "stainless-spec") continue;
    if (byStep[step].length !== 1) {
      return { ok: false as const, error: `Please choose one option for ${stepLabel(step)}.`, status: 400 };
    }
  }

  const carbonAddons = byStep["carbon-addon"].filter((o) => o.clearsContour && !o.parentSlug);
  const carbonContours = byStep["carbon-addon"].filter((o) => !!o.parentSlug);
  if (carbonAddons.length > 1) return { ok: false as const, error: "Choose at most one carbon barrel addon.", status: 400 };
  if (carbonContours.length > 1) return { ok: false as const, error: "Choose one carbon contour.", status: 400 };

  const stainless = byStep["stainless-spec"];
  const usingCarbon = carbonAddons.length === 1;
  if (usingCarbon) {
    if (stainless.length) return { ok: false as const, error: "A carbon barrel replaces the stainless contour.", status: 400 };
    if (carbonContours.length !== 1) return { ok: false as const, error: "Choose a carbon contour for the carbon barrel addon.", status: 400 };
    if (carbonContours[0].parentSlug !== carbonAddons[0].slug) {
      return { ok: false as const, error: "Choose a carbon contour that belongs to the selected carbon addon.", status: 400 };
    }
  } else {
    if (carbonContours.length) return { ok: false as const, error: "Select the carbon barrel addon before choosing a carbon contour.", status: 400 };
    if (stainless.length !== 1) return { ok: false as const, error: "Please choose one stainless barrel specification.", status: 400 };
    const contour = stainless[0];
    if (contour.specFamily && contour.specFamily !== selection.specFamily) {
      return { ok: false as const, error: "The stainless specification must match the chosen rimfire or centrefire family.", status: 400 };
    }
  }

  const lineItems = selected
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .map((o) => ({
      slug: o.slug,
      name: o.name,
      stepKey: o.stepKey,
      sku: o.sku || "",
      priceCents: o.priceCents,
      currency: o.currency || "ZAR",
    }));
  const totalCents = lineItems.reduce((n, item) => n + item.priceCents, 0);
  return { ok: true as const, lineItems, totalCents, currency: "ZAR", specFamily: selection.specFamily, usingCarbon };
}

export function runningTotalCents(optionSlugs: string[], catalogue: Cat) {
  const bySlug = new Map((catalogue?.configuratorOptions ?? []).map((o) => [o.slug, o]));
  let total = 0;
  for (const slug of new Set(optionSlugs)) {
    const option = bySlug.get(slug);
    if (option) total += option.priceCents;
  }
  return total;
}

export function optionsForStep(
  stepKey: string,
  catalogue: Cat,
  { specFamily = "", parentSlug = "", requireParent = false }: { specFamily?: string; parentSlug?: string; requireParent?: boolean } = {},
) {
  return (catalogue?.configuratorOptions ?? [])
    .filter((o) => {
      if (o.stepKey !== stepKey) return false;
      if (specFamily && o.specFamily && o.specFamily !== specFamily) return false;
      if (requireParent) return o.parentSlug === parentSlug;
      if (stepKey === "carbon-addon") {
        if (parentSlug) return o.parentSlug === parentSlug;
        return !o.parentSlug;
      }
      return true; // The preceding branch already returned for carbon-addon.
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export function configuratorReady(catalogue: Cat) {
  const groups = catalogue?.configuratorGroups ?? [];
  const options = catalogue?.configuratorOptions ?? [];
  if (!groups.length || !options.length) return false;
  return ["stock", "barrel-brand", "stainless-spec", "trigger", "case"].every((step) =>
    options.some((o) => o.stepKey === step && !o.parentSlug),
  );
}

function stepLabel(step: string) {
  return (
    {
      stock: "stock / chassis",
      "barrel-brand": "barrel brand",
      "stainless-spec": "barrel specification",
      "carbon-addon": "carbon addon",
      trigger: "trigger",
      case: "case / bag",
    } as Record<string, string>
  )[step] ?? step;
}

export const configuratorStepKeys = [
  "stock",
  "barrel-brand",
  "stainless-spec",
  "carbon-addon",
  "trigger",
  "case",
] as const;

export const configuratorStepLabels: Record<(typeof configuratorStepKeys)[number], string> = {
  stock: "Stock / chassis",
  "barrel-brand": "Barrel brand",
  "stainless-spec": "Stainless specification",
  "carbon-addon": "Carbon add-on",
  trigger: "Trigger",
  case: "Case / bag",
};

export type CompanyPriceRow = {
  defaultCode: string;
  listPriceZar: number;
  name: string;
  companyId: number;
};

/**
 * One company-2 row whose name contains the brand and every token.
 * More than one match is not a price.
 */
export function matchingListPrice(
  rows: CompanyPriceRow[],
  brand: RegExp,
  tokens: string[],
  accept?: (name: string) => boolean,
) {
  const branded = rows.filter((row) => brand.test(row.name) || brand.test(row.defaultCode));
  if (!branded.length) return { kind: "absent" as const };
  const wanted = tokens.map((token) => token.toLowerCase()).filter(Boolean);
  const matched = branded.filter((row) => {
    const name = row.name.toLowerCase();
    if (accept && !accept(row.name)) return false;
    return wanted.every((token) => name.includes(token));
  });
  if (matched.length === 1) return { kind: "priced" as const, totalZar: matched[0].listPriceZar };
  return { kind: "quote" as const };
}

export function hardyNameFits(name: string, modelName: string) {
  const text = name.toLowerCase();
  const model = modelName.toLowerCase();
  if (model === "project x" && /hunter|carbon/.test(text)) return false;
  if (model === "project x hunter" && /carbon/.test(text)) return false;
  return true;
}

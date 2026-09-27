import { brandSales, type BrandSales } from "./brand-sales";
import { rebuildCollectionTitle, rebuildModelsFor } from "./brand-sales-rebuild";

export function salesWithRebuild(slug: string): BrandSales | undefined {
  const sales = brandSales[slug];
  if (!sales) return undefined;
  const models = rebuildModelsFor(slug);
  if (!models.length) return sales;
  return {
    ...sales,
    models,
    collectionTitle: rebuildCollectionTitle(slug, sales.collectionTitle),
  };
}

import { InnerPage } from "@/components/inner-page";
import { ProductCard } from "@/components/product-card";
import type { CollectionItem } from "@/lib/catalogue";

export function CategoryShelfPage({
  number,
  title,
  intro,
  items,
}: {
  number: string;
  title: string;
  intro: string;
  items: CollectionItem[];
}) {
  return (
    <InnerPage number={number} title={title} description={intro}>
      <section className="wrap catalogue-page category-shelf" aria-label={title}>
        {items.length ? (
          <div className="collection-grid">
            {items.map((item, index) => (
              <ProductCard key={item.slug} item={item} index={index} quote />
            ))}
          </div>
        ) : (
          <p className="category-empty">
            This line is still being mapped from the catalogue. Email info@customnation.co.za and we will quote it.
          </p>
        )}
      </section>
    </InnerPage>
  );
}

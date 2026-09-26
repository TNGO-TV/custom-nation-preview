const PRODUCT_SLOTS = [1, 2, 3, 4] as const;

/** Exclusive-brand product line. Four place markers — no photography, no product copy. */
export function BrandProductLine() {
  return (
    <section className="brand-product-line" aria-label="Product line">
      <p className="eyebrow">
        <span className="red-line" />
        Product line
      </p>
      <h2>Product line</h2>
      <ol className="brand-product-slots">
        {PRODUCT_SLOTS.map((slot) => (
          <li key={slot}>
            <div className="brand-product-visual" aria-hidden="true" />
            <p>[PLACEHOLDER: Product {slot}]</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

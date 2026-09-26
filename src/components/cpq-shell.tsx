/** Staff and sale configurator shell. Place markers only — photos and copy come later. */
export function CpqShell() {
  return (
    <div className="cpq-shell">
      <div className="cpq-stage">
        <section className="cpq-panel cpq-visual" aria-label="Visual">
          <p className="eyebrow">
            <span className="red-line" />
            Visual
          </p>
          <div className="cpq-slot">[PLACEHOLDER: visual / house photo]</div>
        </section>
        <aside className="cpq-panel cpq-price" aria-label="Price">
          <p className="eyebrow">
            <span className="red-line" />
            Price
          </p>
          <div className="cpq-slot">[PLACEHOLDER: live price card]</div>
          <button className="button red cpq-submit" type="button" disabled>
            [PLACEHOLDER: submit → Odoo Sales quote company 2]
          </button>
        </aside>
      </div>
      <section className="cpq-panel" aria-label="Options">
        <p className="eyebrow">
          <span className="red-line" />
          Options
        </p>
        <div className="cpq-slot cpq-scroller">[PLACEHOLDER: option steps / scroller]</div>
      </section>
      <section className="cpq-panel" aria-label="Selected specs">
        <p className="eyebrow">
          <span className="red-line" />
          Specs
        </p>
        <div className="cpq-slot">[PLACEHOLDER: selected specs]</div>
      </section>
    </div>
  );
}

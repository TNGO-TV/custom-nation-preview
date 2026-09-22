import { useState } from "react";
import type { MdtFeatureTile } from "@/lib/mdt-house";

export function MdtFeatureCarousel({ features, label }: { features: MdtFeatureTile[]; label: string }) {
  const slides = features.filter((item, index) => features.findIndex((row) => row.src === item.src) === index);
  const [index, setIndex] = useState(0);
  if (!slides.length) return null;
  const current = slides[Math.min(index, slides.length - 1)];

  return (
    <aside className="mdt-feature-carousel" aria-label={label}>
      <figure className="mdt-feature-slide">
        <img src={current.src} alt={current.caption} />
        {current.caption ? <figcaption>{current.caption}</figcaption> : null}
      </figure>
      {slides.length > 1 ? (
        <div className="mdt-feature-nav">
          <button type="button" onClick={() => setIndex((value) => (value - 1 + slides.length) % slides.length)}>
            Previous
          </button>
          <span>
            {index + 1} / {slides.length}
          </span>
          <button type="button" onClick={() => setIndex((value) => (value + 1) % slides.length)}>
            Next
          </button>
        </div>
      ) : null}
    </aside>
  );
}

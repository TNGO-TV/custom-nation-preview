import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";
import type { CollectionItem } from "@/lib/catalogue";

export function ProductCard({ item, index = 0 }: { item: CollectionItem; index?: number }) {
  return (
    <Link
      className={`product-card range-${item.imageKind || "product"}-image ${item.imageDark ? "product-image-dark" : ""}`}
      href={`/collection/${item.slug}`}
    >
      <div className="product-visual">
        <span className="product-index">
          {String(index + 1).padStart(2, "0")} / {item.brand.toUpperCase()}
        </span>
        {item.imageKind === "brand" && <span className="product-media-label">Brand mark</span>}
        <ArrowUpRight className="product-arrow" size={20} />
        {item.image ? (
          <img
            src={item.image}
            alt={item.imageAlt || `${item.brand} ${item.name}`}
            width={item.width}
            height={item.height}
            loading="lazy"
          />
        ) : (
          <strong className="brand-wordmark">{item.brand}</strong>
        )}
      </div>
      <div className="product-description">
        <div>
          <span className="eyebrow">{item.category}</span>
          <h3>{item.name}</h3>
          <span className="product-brand-name">{item.brand}</span>
        </div>
        <span className="round-arrow">
          <ArrowRight size={18} />
        </span>
      </div>
    </Link>
  );
}

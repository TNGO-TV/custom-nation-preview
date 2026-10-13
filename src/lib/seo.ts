const SITE = "https://customnation.co.za";
const DEFAULT_IMAGE = `${SITE}/images/heroes/share-default.jpg`;

export function pageHead(
  title: string,
  description: string,
  path: string,
  options?: { image?: string; index?: boolean },
) {
  const url = `${SITE}${path}`;
  const image = options?.image || DEFAULT_IMAGE;
  const index = options?.index !== false;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: index ? "index,follow" : "noindex,nofollow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { property: "og:image", content: image },
      { property: "og:locale", content: "en_ZA" },
      { property: "og:site_name", content: "Custom Nation" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

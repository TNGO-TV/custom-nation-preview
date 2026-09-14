import content from "./brand-editorial.json";

export type BrandFeatured = {
  kind: "image" | "video";
  src: string;
  alt: string;
  caption?: string;
  title?: string;
  width?: number;
  height?: number;
  poster?: string;
  url?: string;
};

export type BrandLibraryItem = {
  title: string;
  description: string;
  type: string;
  url?: string;
  src?: string;
  poster?: string;
};

export type BrandEditorial = {
  featured?: BrandFeatured;
  sections: { title: string; paragraphs: string[]; source: string }[];
  support: { scope: string; text: string; source: string }[];
  gallery: {
    src: string;
    alt: string;
    caption: string;
    width: number;
    height: number;
    kind: "brand" | "product";
    source: string;
  }[];
  library: BrandLibraryItem[];
  libraryEyebrow?: string;
  libraryTitle?: string;
  libraryIntro?: string;
};

export const brandEditorial = content as Record<string, BrandEditorial>;

export function youtubeId(url?: string) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) return parsed.pathname.replace("/", "").slice(0, 11) || null;
    const fromQuery = parsed.searchParams.get("v");
    if (fromQuery) return fromQuery.slice(0, 11);
    const parts = parsed.pathname.split("/").filter(Boolean);
    const marker = parts.findIndex((part) => part === "embed" || part === "shorts");
    if (marker >= 0 && parts[marker + 1]) return parts[marker + 1].slice(0, 11);
  } catch {
    return null;
  }
  return null;
}

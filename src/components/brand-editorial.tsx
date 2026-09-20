import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { youtubeId } from "@/lib/brand-editorial";
import type { BrandFilm, BrandPhoto } from "@/lib/catalogue";
import { Link } from "@/components/site-chrome";
import { photoHouseFit } from "@/lib/brand-house";
import mediaData from "./brand-media-data.json";
import { salesFor } from "@/lib/brand-sales";

export const PHOTO_SLOTS = 5;

export function BrandHouseClose({
  href = "/customise",
  label = "Build a rifle.",
}: {
  href?: string;
  label?: string;
}) {
  return (
    <section className="closing">
      <div className="wrap closing-inner">
        <div className="eyebrow">Custom Nation.</div>
        <Link href={href}>
          <h2>{label}</h2>
          <ArrowUpRight strokeWidth={1} />
        </Link>
      </div>
    </section>
  );
}
const media: Record<
  string,
  { kind: string; alt: string; width: number; height: number }
> = mediaData;

export function FilmPlayer({ item }: { item: BrandFilm }) {
  const [loaded, setLoaded] = useState(false);
  const yt = youtubeId(item.url);
  const localVideo = /^\/videos\/[^?#]+\.mp4$/i.test(item.url);
  if (!yt && !localVideo) return null;
  const poster = yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : undefined;
  return (
    <article className="library-film">
      <div className="library-player">
        {localVideo ? (
          <video src={item.url} controls preload="metadata" poster={undefined} aria-label={item.title || "Film"} />
        ) : !loaded ? (
          <button
            type="button"
            className="film-load film-load-poster"
            onClick={() => setLoaded(true)}
            aria-label={item.title || "Load film"}
            style={poster ? { backgroundImage: `url(${poster})` } : undefined}
          >
            <span aria-hidden="true">▶</span>
            <span>{item.title || "Play"}</span>
          </button>
        ) : (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0`}
            title={item.title || "Film"}
            allow="encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        )}
      </div>
      {item.title ? (
        <div className="library-player-copy">
          <h3>{item.title}</h3>
        </div>
      ) : null}
    </article>
  );
}

export function BrandMedia({
  slug,
  gallery,
  films,
}: {
  slug?: string;
  gallery: BrandPhoto[];
  films: BrandFilm[];
}) {
  const sales = slug ? salesFor(slug) : undefined;
  const photos = gallery.filter((photo) => photo.src);
  const clips = films.filter((film) => {
    const playable = youtubeId(film.url) || /^\/videos\/[^?#]+\.mp4$/i.test(film.url);
    if (!playable) return false;
    if (sales && !sales.allowFilm(film.title || "", film.description)) return false;
    return true;
  });

  return (
    <>
      {photos.length ? (
        <section id="brand-gallery" className="brand-media-section">
          <h2>In the field.</h2>
          <div className="brand-gallery">
            {photos.map((photo) => {
              const detail = media[photo.src];
              const caption = sales?.captionFor(photo.src, photo.caption) || photo.caption || "";
              return (
                <figure
                  className={`brand-gallery-item gallery-${detail?.kind || "photo"} house-frame fit-${photoHouseFit(photo.src)}`}
                  key={photo.src}
                >
                  <img
                    src={photo.src}
                    alt={caption}
                    width={detail?.width}
                    height={detail?.height}
                    loading="lazy"
                    decoding="async"
                  />
                  {caption ? <figcaption>{caption}</figcaption> : null}
                </figure>
              );
            })}
          </div>
        </section>
      ) : null}
      {clips.length ? (
        <section id="brand-library" className="brand-library">
          <h2>From the shop.</h2>
          <div className={`library-stage${clips.length === 1 ? " library-stage-one" : ""}`}>
            {clips.map((film) => (
              <FilmPlayer item={film} key={film.url} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

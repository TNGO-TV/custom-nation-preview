import { useState } from "react";
import { youtubeId } from "@/lib/brand-editorial";
import type { BrandFilm, BrandPhoto } from "@/lib/catalogue";
import mediaData from "./brand-media-data.json";

export const PHOTO_SLOTS = 5;
const media: Record<
  string,
  { kind: string; alt: string; width: number; height: number }
> = mediaData;

function FilmPlayer({ item }: { item: BrandFilm }) {
  const [loaded, setLoaded] = useState(false);
  const yt = youtubeId(item.url);
  const localVideo = /^\/videos\/[^?#]+\.mp4$/i.test(item.url);
  if (!yt && !localVideo) return null;
  return (
    <article className="library-film">
      <div className="library-player">
        {localVideo ? (
          <video
            src={item.url}
            controls
            preload="none"
            aria-label={item.title || "Brand film"}
          />
        ) : !loaded ? (
          <button
            type="button"
            className="film-load"
            onClick={() => setLoaded(true)}
            aria-label={`Load film: ${item.title || "Brand film"}`}
          >
            <span aria-hidden="true">▶</span>
            <span>Load film</span>
            <small>Plays on YouTube</small>
          </button>
        ) : (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${yt}`}
            title={item.title || "Brand film"}
            allow="encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        )}
      </div>
      <div className="library-player-copy">
        {item.title ? <h3>{item.title}</h3> : null}
        {item.description ? <p>{item.description}</p> : null}
        <a className="source-link" href={item.url}>
          Open film
        </a>
      </div>
    </article>
  );
}

export function BrandMedia({
  gallery,
  films,
}: {
  gallery: BrandPhoto[];
  films: BrandFilm[];
}) {
  const photos = gallery.filter((photo) => photo.src);
  const clips = films.filter(
    (film) => youtubeId(film.url) || /^\/videos\/[^?#]+\.mp4$/i.test(film.url),
  );
  return (
    <>
      <section
        id="brand-gallery"
        className="brand-media-section"
        aria-labelledby="gallery-title"
      >
        <div className="eyebrow">
          <span className="red-line" />
          PHOTOGRAPHY
        </div>
        <h2 id="gallery-title">A closer look.</h2>
        {photos.length ? (
          <div className="brand-gallery">
            {photos.map((photo) => {
              const detail = media[photo.src];
              return (
                <figure
                  className={`brand-gallery-item gallery-${detail?.kind || "uncategorised"}`}
                  key={photo.src}
                >
                  <a
                    href={photo.src}
                    aria-label={`Open image: ${photo.caption || detail?.alt || "Brand photograph"}`}
                  >
                    <img
                      src={photo.src}
                      alt={photo.caption || detail?.alt || "Brand photograph"}
                      width={detail?.width}
                      height={detail?.height}
                      loading="lazy"
                      decoding="async"
                    />
                  </a>
                  <figcaption>
                    {photo.caption || detail?.alt || "Brand photograph"}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        ) : (
          <p>Brand photography will be added when it is available.</p>
        )}
      </section>
      {clips.length ? (
        <section
          id="brand-library"
          className="brand-library"
          aria-labelledby="library-title"
        >
          <div className="eyebrow">
            <span className="red-line" />
            FILM
          </div>
          <h2 id="library-title">From the brand.</h2>
          <div
            className={`library-stage${clips.length === 1 ? " library-stage-one" : ""}`}
          >
            {clips.map((film) => (
              <FilmPlayer item={film} key={film.url} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

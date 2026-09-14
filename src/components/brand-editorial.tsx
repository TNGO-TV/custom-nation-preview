import { youtubeId } from "@/lib/brand-editorial";
import type { BrandFilm, BrandPhoto } from "@/lib/catalogue";

export const PHOTO_SLOTS = 5;

function Slot({ label, lead = false }: { label: string; lead?: boolean }) {
  return (
    <div className={`brand-slot${lead ? " brand-slot-lead" : ""}`} aria-label={label}>
      {label}
    </div>
  );
}

function FilmPlayer({ item }: { item: BrandFilm }) {
  const yt = youtubeId(item.url);
  if (!yt) return null;
  return (
    <article className="library-film">
      <div className="library-player">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${yt}`}
          title={item.title || "Brand film"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
      <div className="library-player-copy">
        {item.title ? <h3>{item.title}</h3> : null}
        {item.description ? <p>{item.description}</p> : null}
      </div>
    </article>
  );
}

export function BrandMedia({ gallery, films }: { gallery: BrandPhoto[]; films: BrandFilm[] }) {
  const photos = Array.from({ length: PHOTO_SLOTS }, (_, index) => gallery[index] ?? null);
  const clips = films.filter((film) => film.url);

  return (
    <>
      <section id="brand-gallery" className="brand-media-section" aria-labelledby="gallery-title">
        <div className="eyebrow">
          <span className="red-line" />
          PHOTOGRAPHY
        </div>
        <h2 id="gallery-title">In the field.</h2>
        <div className="brand-gallery">
          {photos.map((photo, index) => (
            <figure
              className={`brand-gallery-item gallery-brand${index === 0 ? " gallery-lead" : ""}`}
              key={photo?.src || `photo-${index + 1}`}
            >
              {photo?.src ? (
                <a href={photo.src} aria-label={photo.caption || `Photograph ${index + 1}`}>
                  <img src={photo.src} alt={photo.caption || ""} loading="lazy" decoding="async" />
                </a>
              ) : (
                <Slot label={`Photograph ${index + 1}`} lead={index === 0} />
              )}
              <figcaption>{photo?.caption || `Photograph ${index + 1}`}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {clips.length ? (
        <section id="brand-library" className="brand-library" aria-labelledby="library-title">
          <div className="eyebrow">
            <span className="red-line" />
            FILM
          </div>
          <h2 id="library-title">From the factory.</h2>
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

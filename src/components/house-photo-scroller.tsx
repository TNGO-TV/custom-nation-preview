/** Horizontal photo scroller — equal fixed frames, cream well. No duplicate srcs. */
export type HouseScrollPhoto = { src: string; caption: string; href?: string };

export function HousePhotoScroller({
  photos,
  label,
}: {
  photos: readonly HouseScrollPhoto[];
  label: string;
}) {
  const unique = photos.filter((photo, index) => photos.findIndex((row) => row.src === photo.src) === index);
  if (!unique.length) return null;
  return (
    <div className="house-photo-scroller" role="region" aria-label={label}>
      <div className="house-photo-track">
        {unique.map((photo) => {
          const inner = (
            <>
              <div className="house-photo-frame">
                <img src={photo.src} alt={photo.caption} loading="lazy" decoding="async" />
              </div>
              {photo.caption ? <figcaption>{photo.caption}</figcaption> : null}
            </>
          );
          return (
            <figure className="house-photo-tile" key={photo.src}>
              {photo.href ? (
                <a className="house-photo-link" href={photo.href}>
                  {inner}
                </a>
              ) : (
                inner
              )}
            </figure>
          );
        })}
      </div>
    </div>
  );
}

/** Horizontal photo scroller — equal fixed frames, cream well, contain. MDT pattern, cream not black. */
export type HouseScrollPhoto = { src: string; caption: string };

export function HousePhotoScroller({
  photos,
  label,
}: {
  photos: readonly HouseScrollPhoto[];
  label: string;
}) {
  return (
    <div className="house-photo-scroller" role="region" aria-label={label}>
      <div className="house-photo-track">
        {photos.map((photo) => (
          <figure className="house-photo-tile" key={photo.src}>
            <div className="house-photo-frame">
              <img src={photo.src} alt={photo.caption} loading="lazy" decoding="async" />
            </div>
            {photo.caption ? <figcaption>{photo.caption}</figcaption> : null}
          </figure>
        ))}
      </div>
    </div>
  );
}

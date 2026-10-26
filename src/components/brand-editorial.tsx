import { useState } from "react";
import { youtubeId } from "@/lib/brand-editorial";
import type { BrandFilm } from "@/lib/catalogue";
import { Link } from "@/components/site-chrome";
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
        </Link>
      </div>
    </section>
  );
}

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

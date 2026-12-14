import { useEffect, useRef } from "react";

/**
 * A shoppable film from Zin.Zan (Tervory). The edge's embed script mounts the player right before
 * its own script tag; dots on the film open the product and "Request a quote" brings the shopper
 * to Custom Nation's contact page. The key is the store's publishable key, made for this site.
 */
export const ZINZAN_EDGE = "https://zinzan.tervory.com";
export const ZINZAN_KEY = "rk_pub_SYIj6AaLszpFRAmyMFkWgmn39JhBEJAaU7qxhOERV8Q";

export function ZinzanFilm({ video, title }: { video: string; title: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    node.replaceChildren();
    const script = document.createElement("script");
    script.src = `${ZINZAN_EDGE}/v1/rig/video-shop/widget.js`;
    script.defer = true;
    script.dataset.key = ZINZAN_KEY;
    script.dataset.video = video;
    script.setAttribute("data-quote", "");
    node.appendChild(script);
    return () => node.replaceChildren();
  }, [video]);
  return <div ref={host} className="zinzan-film" aria-label={title} />;
}

/** TNGO's own player for brand sites: the film streams from TNGO with Zin.Zan's product moments. */
export function TngoEmbed({ video, title }: { video: string; title: string }) {
  return (
    <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", background: "#000" }}>
      <iframe
        src={`https://tngo.tv/embed/custom-nation/${video}`}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
      />
    </div>
  );
}

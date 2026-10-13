import { buildVisualStack, type RifleBuild, type VisualSlot } from "@/lib/rifle-builder";

/** Shared rifle visual. Empty cream well until a house card is chosen. */
export function ConfiguratorVisual({ build, active }: { build: RifleBuild; active?: VisualSlot | null }) {
  const frames = buildVisualStack(build);
  return (
    <div className="cpq-visual-stack" role="list" aria-label="Rifle components">
      {frames.map((frame) => {
        const showPhoto = frame.chosen && Boolean(frame.src);
        return (
          <figure
            className={frame.id === active ? "cpq-visual-frame is-active" : "cpq-visual-frame"}
            data-slot={frame.id}
            data-chosen={showPhoto ? "true" : "false"}
            key={frame.id}
            role="listitem"
          >
            <div className="cpq-visual-media">
              {showPhoto ? <img src={frame.src} alt="" /> : null}
            </div>
            <figcaption>
              <span>{frame.label}</span>
              <strong>{frame.chosen ? frame.caption : "Not chosen"}</strong>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

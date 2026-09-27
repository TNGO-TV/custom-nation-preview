import { buildVisualStack, type RifleBuild, type VisualSlot } from "@/lib/rifle-builder";

/** Shared rifle visual. Photos only for chosen slots. Unchosen stays an empty well. */
export function ConfiguratorVisual({ build, active }: { build: RifleBuild; active?: VisualSlot | null }) {
  const frames = buildVisualStack(build);
  return (
    <div className="cpq-visual-stack" role="list" aria-label="Rifle components">
      {frames.map((frame) => (
        <figure
          className={frame.id === active ? "cpq-visual-frame is-active" : "cpq-visual-frame"}
          data-slot={frame.id}
          data-chosen={frame.chosen ? "true" : "false"}
          key={frame.id}
          role="listitem"
        >
          {frame.chosen ? <img src={frame.src} alt="" /> : <div className="cpq-visual-empty" aria-hidden="true" />}
          <figcaption>
            <span>{frame.label}</span>
            <strong>{frame.chosen ? frame.caption : "Not chosen"}</strong>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

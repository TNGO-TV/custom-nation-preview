import { buildVisualStack, type RifleBuild, type VisualSlot } from "@/lib/rifle-builder";

/** Shared rifle visual. House photos for stock, action, barrel, trigger, and glass. */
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
          <img src={frame.src} alt="" />
          <figcaption>
            <span>{frame.label}</span>
            <strong>{frame.caption}</strong>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

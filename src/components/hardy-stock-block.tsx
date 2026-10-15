import { useState } from "react";
import { BrandConfigSplit, ChangeChoice, ConfigTiles, HardyPrice } from "@/components/brand-config-tiles";
import { HARDY_STOCKS } from "@/lib/rifle-builder";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

/** Hardy stays off /customise. This picker is the brand page only. */
export function HardyStockBlock() {
  const [modelId, setModelId] = useState("");
  const model = HARDY_STOCKS.find((item) => item.id === modelId);

  return (
    <BrandConfigSplit label="Choose a Hardy rifle">
      <p className="eyebrow">
        <EyebrowPipe />
        Build this rifle
      </p>
      <h2>Choose a Hardy.</h2>
      <ConfigTiles
        label="Model"
        items={HARDY_STOCKS.map((item) => ({ id: item.id, name: item.name, image: item.image }))}
        value={modelId}
        onChange={setModelId}
      />
      {modelId ? <ChangeChoice label="Change model" onClick={() => setModelId("")} /> : null}
      <HardyPrice modelName={model?.name ?? ""} />
    </BrandConfigSplit>
  );
}

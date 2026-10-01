import { useState } from "react";
import {
  BrandConfigSplit,
  ChangeChoice,
  ConfigTiles,
  KrosegPrice,
  useCompanyPriceRows,
} from "@/components/brand-config-tiles";
import { KROSEG_MODELS } from "@/lib/rifle-builder";

/** Half-page Kroseg picker. Price only when a company-2 Kroseg row matches. */
export function KrosegStockBlock() {
  const [modelId, setModelId] = useState("");
  const [colourId, setColourId] = useState("");
  const rows = useCompanyPriceRows();
  const model = KROSEG_MODELS.find((item) => item.id === modelId);
  const colour = model?.colours?.find((item) => item.id === colourId);

  return (
    <BrandConfigSplit label="Choose a Kroseg stock">
      <p className="eyebrow">
        <span className="red-line" />
        Build this stock
      </p>
      <h2>Model. Colour.</h2>
      <ConfigTiles
        label="Model"
        items={KROSEG_MODELS.map((item) => ({ id: item.id, name: item.name, image: item.image }))}
        value={modelId}
        onChange={(id) => {
          setModelId(id);
          setColourId("");
        }}
      />
      {modelId ? (
        <ChangeChoice
          label="Change model"
          onClick={() => {
            setModelId("");
            setColourId("");
          }}
        />
      ) : null}
      {model?.colours?.length ? (
        <>
          <p className="brand-config-label">Colour</p>
          <ConfigTiles
            label="Colour"
            shape="colour"
            items={model.colours.map((item) => ({ id: item.id, name: item.name, image: item.image }))}
            value={colourId}
            onChange={setColourId}
          />
          {colourId ? <ChangeChoice label="Change colour" onClick={() => setColourId("")} /> : null}
        </>
      ) : null}
      <KrosegPrice rows={rows} modelName={model?.name ?? ""} colourName={colour?.name ?? ""} />
    </BrandConfigSplit>
  );
}

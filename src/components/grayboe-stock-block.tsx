import { useState } from "react";
import { CpqPriceCard } from "@/components/cpq-shell";
import { EyebrowPipe } from "@/components/eyebrow-pipe";
import {
  BrandConfigSplit,
  ChangeChoice,
  ChoiceChips,
  ConfigTiles,
} from "@/components/brand-config-tiles";
import { GRAYBOE_MODELS } from "@/lib/rifle-builder";

/** Same inlet list as the main rifle configurator stock step. */
export const GRAYBOE_INLETS = [
  "Rem 700 / 700 Clone Short Action",
  "Rem 700 / 700 Clone Long Action",
  "Howa 1500 Short Action",
  "Howa 1500 Long Action",
  "Tikka T3 / T3X",
  "Mossberg Patriot Short Action",
  "Ruger American Short Action",
  "Ruger American Long Action",
  "Savage 110 Short Action",
  "Savage 110 Long Action",
] as const;

/** Half-page Grayboe picker for /brands/grayboe. Photos are GRAYBOE_MODELS. */
export function GrayboeStockBlock() {
  const [modelId, setModelId] = useState("");
  const [colourId, setColourId] = useState("");
  const [inlet, setInlet] = useState("");
  const model = GRAYBOE_MODELS.find((item) => item.id === modelId);

  return (
    <BrandConfigSplit label="Choose a Grayboe stock">
      <p className="eyebrow">
        <EyebrowPipe />
        Build this stock
      </p>
      <h2>Stock. Colour. Inlet.</h2>
      <ConfigTiles
        label="Stock"
        items={GRAYBOE_MODELS.map((item) => ({ id: item.id, name: item.name, image: item.image }))}
        value={modelId}
        onChange={(id) => {
          setModelId(id);
          setColourId("");
          setInlet("");
        }}
      />
      {modelId ? (
        <ChangeChoice
          label="Change model"
          onClick={() => {
            setModelId("");
            setColourId("");
            setInlet("");
          }}
        />
      ) : null}
      {model ? (
        <>
          <p className="brand-config-label">Colour</p>
          <ConfigTiles
            label="Colour"
            shape="colour"
            items={model.colours.map((colour) => ({ id: colour.id, name: colour.name, image: colour.image }))}
            value={colourId}
            onChange={(id) => {
              setColourId(id);
              setInlet("");
            }}
          />
          {colourId ? <ChangeChoice label="Change colour" onClick={() => { setColourId(""); setInlet(""); }} /> : null}
        </>
      ) : null}
      {model && colourId ? (
        <ChoiceChips label="Inlet" items={[...GRAYBOE_INLETS]} value={inlet} onChange={setInlet} />
      ) : null}
      <CpqPriceCard totalZar={null} />
    </BrandConfigSplit>
  );
}

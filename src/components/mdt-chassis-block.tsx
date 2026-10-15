import { useState } from "react";
import { youtubeId } from "@/lib/brand-editorial";
import { BrandConfigSplit, ChangeChoice, ChoiceChips, ConfigTiles } from "@/components/brand-config-tiles";
import { MDT_CHASSIS } from "@/lib/mdt-chassis-build";
import { mdtProducts } from "@/lib/mdt-house";
import { ACTION_BRANDS, ACTION_MODELS, MDT_MODELS } from "@/lib/rifle-builder";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

const ADDON_SOURCE: Record<string, string> = {
  elite: "acc-elite",
  "premier-gen-2": "acc-premier-gen2",
  hnt26: "hnt26",
};

function chassisVideo(modelId: string) {
  if (modelId === "drt") return mdtProducts.find((product) => product.id === "drt")?.films[0]?.url ?? "";
  const sourceId = modelId === "elite" ? "acc-elite" : modelId === "premier-gen-2" ? "acc-premier-gen2" : modelId;
  return MDT_CHASSIS.find((chassis) => chassis.id === sourceId)?.video ?? "";
}

function ChassisFilm({ modelId }: { modelId: string }) {
  const id = youtubeId(chassisVideo(modelId));
  if (!id) return <aside className="brand-config-reserve" aria-hidden="true" />;
  return (
    <aside className="brand-config-film" aria-label="Chassis film">
      <div className="brand-config-film-frame">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}`}
          title="Chassis film"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </aside>
  );
}

/** Half-page MDT chassis builder. Colours and photos come from MDT_MODELS. */
export function MdtChassisBlock() {
  const [modelId, setModelId] = useState("");
  const [colourId, setColourId] = useState("");
  const [actionBrand, setActionBrand] = useState("");
  const [actionModel, setActionModel] = useState("");
  const [addons, setAddons] = useState<Record<string, string>>({});
  const model = MDT_MODELS.find((item) => item.id === modelId);
  const actionModels = ACTION_MODELS[actionBrand] ?? [];
  const addonGroups = MDT_CHASSIS.find((chassis) => chassis.id === ADDON_SOURCE[modelId])?.addons ?? [];

  function chooseBrand(id: string) {
    const models = ACTION_MODELS[id] ?? [];
    setActionBrand(id);
    setActionModel(models.length === 1 ? models[0].id : "");
    setAddons({});
  }

  return (
    <BrandConfigSplit label="Choose an MDT chassis" aside={<ChassisFilm modelId={modelId} />}>
      <p className="eyebrow">
        <EyebrowPipe />
        Build this chassis
      </p>
      <h2>Chassis. Colour. Action.</h2>
      <ConfigTiles
        label="Chassis"
        items={MDT_MODELS.map((item) => ({ id: item.id, name: item.name, image: item.image }))}
        value={modelId}
        onChange={(id) => {
          setModelId(id);
          setColourId("");
          setActionBrand("");
          setActionModel("");
          setAddons({});
        }}
      />
      {modelId ? (
        <ChangeChoice
          label="Change chassis"
          onClick={() => {
            setModelId("");
            setColourId("");
            setActionBrand("");
            setActionModel("");
            setAddons({});
          }}
        />
      ) : null}
      {model?.colours?.length ? (
        <>
          <p className="brand-config-label">Colour</p>
          <ConfigTiles
            label="Colour"
            shape="colour"
            items={model.colours.map((colour) => ({ id: colour.id, name: colour.name, image: colour.image }))}
            value={colourId}
            onChange={(id) => {
              setColourId(id);
              setActionBrand("");
              setActionModel("");
              setAddons({});
            }}
          />
          {colourId ? (
            <ChangeChoice
              label="Change colour"
              onClick={() => {
                setColourId("");
                setActionBrand("");
                setActionModel("");
                setAddons({});
              }}
            />
          ) : null}
        </>
      ) : null}
      {colourId ? (
        <>
          <p className="brand-config-label">Action</p>
          <ConfigTiles
            label="Action"
            items={ACTION_BRANDS.map((item) => ({ id: item.id, name: item.name, image: item.image }))}
            value={actionBrand}
            onChange={chooseBrand}
          />
          {actionBrand ? (
            <ChangeChoice
              label="Change action"
              onClick={() => {
                setActionBrand("");
                setActionModel("");
                setAddons({});
              }}
            />
          ) : null}
        </>
      ) : null}
      {actionBrand && actionModels.length ? (
        <>
          <p className="brand-config-label">Action model</p>
          <ConfigTiles
            label="Action model"
            items={actionModels.map((item) => ({ id: item.id, name: item.name, image: item.image }))}
            value={actionModel}
            onChange={(id) => {
              setActionModel(id);
              setAddons({});
            }}
          />
          {actionModels.length > 1 && actionModel ? (
            <ChangeChoice label="Change action model" onClick={() => { setActionModel(""); setAddons({}); }} />
          ) : null}
        </>
      ) : null}
      {actionModel ? (
        addonGroups.length ? (
          addonGroups.map((group) => (
            <ChoiceChips
              key={group.id}
              label={group.label}
              items={group.options}
              value={addons[group.id] ?? ""}
              onChange={(option) => setAddons((current) => ({ ...current, [group.id]: option }))}
            />
          ))
        ) : (
          <>
            <p className="brand-config-label">Add-on</p>
            <p className="brand-config-quote">Quote on request</p>
          </>
        )
      ) : null}
    </BrandConfigSplit>
  );
}

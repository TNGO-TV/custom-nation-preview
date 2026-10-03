import { GRAYBOE_MODELS } from "./rifle-builder";

const G = "/images/brand-photography/grayboe";

export type GrayboeColour = { src: string; caption: string };
export type GrayboeModel = {
  id: string;
  name: string;
  kicker?: string;
  intro: string;
  features: readonly string[];
  video: string;
  colours: readonly GrayboeColour[];
};

function slideSrc(image: string) {
  const file = image.split("/").pop()?.replace(/\.(png|jpe?g|webp)$/i, ".webp");
  return file ? `/images/brand-photography/grayboe-slides/${file}` : image;
}

function colourSlides(modelId: string, modelName: string): GrayboeColour[] {
  const model = GRAYBOE_MODELS.find((item) => item.id === modelId);
  return (model?.colours ?? []).flatMap((colour) =>
    colour.image
      ? [{ src: slideSrc(colour.image), caption: `${modelName} — ${colour.name}` }]
      : [],
  );
}

export const grayboeHero = "/images/brand-heroes/grayboe-rifle-stocks.jpeg";

export const grayboeIntro = [
  "All Grayboe products are made and manufactured in America, by working class Americans, for working class Americans. You'll find we are synonymous with bald eagles, Chuck Norris's beard, fresh rocky mountain brewed Coors Original and Ronald freaking Reagan! Why you ask? Because we represent the American dream.",
  "It's more than just a rifle stock, it's The People's Riflestock.",
] as const;

export const grayboeModels: readonly GrayboeModel[] = [
  {
    id: "flagstaff",
    name: "FLAGSTAFF",
    kicker: "A RIFLESTOCK BUILT TO LAST",
    intro:
      "Robust material composition that is engineered to endure the toughest environmental conditions, this stock resists warping and maintains its structural integrity even in extreme temperatures. The stock material is trusted in military and industrial applications, is weather resistant, trail tested and built to perform season after season.",
    features: [
      "Weight is just under 1.2kg WITH the Universal Mini Chassis included",
      "Grip and recoil: A 35° degree grip angle with texture to provide a positive grip in the elements with muzzle rise mitigation recoil pad.",
      "Fits all AICS magazines, no bottom metal required.",
      "Traditional ergonomics and feel.",
      "Quick target acquisition.",
      "MLOK rail and 4 flush cups.",
    ],
    video: "https://youtu.be/uuAT1JfrU_E",
    colours: colourSlides("flagstaff", "Flagstaff"),
  },
  {
    id: "halo",
    name: "HALO",
    kicker: "BUILT FOR DISTANCE",
    intro:
      "The Halo combines strength, balance and comfort in a modern precision driven design. Engineered for long range shooters, it offers consistent performance shot after shot. Interchangeable with the Universal Mini Chassis. The Halo is molded from impact-resistant polymer, weatherproof and tough. Refined ergonomics and modern long-range features, gives hunters a rugged, confident platform for stretching shots in any terrain",
    features: [
      "Weight with Universal Mini Chassis weighs 1.5kg",
      "Comfortable vertical grip with palm swell and trigger finger groove.",
      "Built tough made of impact resistant polymer.",
      "Length of pull Minimum is 13.75\" with all spacers removed.",
      "Fits all AICS magazines, no bottom metal required.",
      "MLOK rail and 4 flush cups.",
    ],
    video: "https://youtu.be/xpSbci6pUU8",
    colours: colourSlides("halo", "Halo"),
  },
  {
    id: "phoenix-2",
    name: "PHOENIX 2",
    intro:
      "The Grayboe Phoenix 2 is the latest marvel in rifle stock innovation. With Enhanced ergonomics, cutting-edge features and exceptional durability and performance makes The Phoenix 2 the leading rifle stock for long-range hunting and is built for shooters who demand strength, precision and adaptability. The Phoenix 2 stands as a testament to Grayboe's reputation as a leader in rifle stock innovation.",
    features: [
      "Adjustable Cheek Piece with a quick adjustable knob.",
      "Adjustable Length of Pull (LOP) ranging from 12.5\" to 13.5\"",
      "Grayboe \"G\" Recoil Pad",
      "Unbeatable weight to performance ratio weighing in at just over 1kg.",
      "Fits all Rem 700 / clone actions",
      "Barrel contours up to and including a 1.250\" straight barrel.",
      "Vertical grip, MLOK rail & 4 flush cups",
    ],
    video: "https://youtu.be/hCA6N8onm8M",
    colours: colourSlides("phoenix-2", "Phoenix 2"),
  },
  {
    id: "core",
    name: "THE CORE",
    intro:
      "The strongest carbon fiber rifle stock ever built, by far. Forged from advanced carbon fiber, the Core delivers unmatched strength, rigidity and balance. Perfectly engineered for long range precision and competition. The ultimate fusion of durability and accuracy.",
    features: [
      "Weighing in at 2.7kg with UMC installed",
      "adjustable cheek piece w/side to side adjustment",
      "Techno gel grayboe recoil pad w/ adjustable lop spacers",
      "full length mlok rail on bottom of forend for attachments",
      "7 quick detach inserts for rifle sling attachment",
    ],
    video: "https://youtu.be/ptymm-dW6Ls",
    colours: colourSlides("core", "The Core"),
  },
];

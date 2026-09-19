import { GRAYBOE_MODELS } from "./rifle-builder";
import type { BrandFilm } from "./catalogue";

export const grayboeIntro = [
  "All Grayboe products are made and manufactured in America, by working class Americans, for working class Americans. You'll find we are synonymous with bald eagles, Chuck Norris's beard, fresh rocky mountain brewed Coors Original and Ronald freaking Reagan. Why do you ask? Because we represent the American dream.",
  "It's more than just a rifle stock; it's The People's Rifle stock.",
];

export const grayboeUmc = {
  title: "The Universal Mini Chassis",
  copy: [
    "The Universal Mini Chassis (UMC) is designed to offer shooters the ultimate versatility.",
    "With your Grayboe stock and the UMC you have the ultimate flexibility to shoot any brand or calibre, a long and short action, using the same Grayboe stock.",
    "Simply bolt your rifle to the UMC and then fit it into your Grayboe stock. Want to change calibre? No problem — fit a UMC to your rifle and drop it into the same Grayboe stock. In under 3 minutes you can go from 7mm PRC to 6mm Dasher.",
  ],
  image: "/images/collection/grayboe-umc.jpg",
  moreHref: "#umc-videos",
};

export const grayboeModels = [
  {
    id: "flagstaff",
    name: "Flagstaff",
    intro:
      "The hunting stock for weather and miles. Impact-resistant polymer, a modular chassis underneath, and a fit that stays with you on the hill.",
    film: {
      title: "The Flagstaff",
      url: "https://www.youtube.com/watch?v=erb2nUCVGmo",
      description: "Grayboe Flagstaff introduction.",
    },
    stills: [
      { src: "/images/brand-photography/grayboe/flagstaff-field.jpg", caption: "Flagstaff in the field" },
      { src: "/images/brand-photography/grayboe/flagstaff-black.jpg", caption: "Flagstaff black" },
      { src: "/images/collection/grayboe-flagstaff.jpg", caption: "Flagstaff" },
    ],
  },
  {
    id: "phoenix-2",
    name: "Phoenix 2",
    intro:
      "Cheek and length of pull move. Light enough to carry. A chassis that still looks like a stock.",
    film: {
      title: "Phoenix 2",
      url: "https://www.youtube.com/watch?v=heabYpKh-Qs",
      description: "Phoenix 2 rails, from Grayboe.",
    },
    stills: [
      { src: "/images/brand-photography/grayboe/phoenix-field.jpg", caption: "Phoenix 2 in the field" },
      { src: "/images/brand-photography/grayboe/phoenix-studio.jpg", caption: "Phoenix 2" },
      { src: "/images/collection/grayboe-phoenix-2.jpg", caption: "Phoenix 2" },
    ],
  },
  {
    id: "halo",
    name: "Halo",
    intro:
      "A long-range hunting stock with a fit you can live behind. Universal Mini Chassis compatible, so one stock can take more than one rifle.",
    film: {
      title: "Halo and the Universal Mini Chassis",
      url: "https://www.youtube.com/watch?v=OenwxCAI6OY",
      description: "Installing the UMC in a Halo, from Grayboe.",
    },
    stills: [
      { src: "/images/brand-photography/grayboe/halo-field.jpg", caption: "Halo in the field" },
      { src: "/images/brand-photography/grayboe/halo-timber.jpg", caption: "Halo timber" },
      { src: "/images/collection/grayboe-halo.jpg", caption: "Halo" },
    ],
  },
  {
    id: "core",
    name: "The Core",
    intro:
      "Forged carbon or forged fiberglass. The rigid stock for a rifle that has to stay true.",
    film: {
      title: "The Core",
      url: "https://www.youtube.com/watch?v=ptymm-dW6Ls",
      description: "The Core, from Grayboe.",
    },
    stills: [
      { src: "/images/brand-photography/grayboe/core-carbon.jpg", caption: "Core forged carbon" },
      { src: "/images/brand-photography/grayboe/core-kodiak.jpg", caption: "Core Kodiak" },
      { src: "/images/collection/grayboe-core.png", caption: "The Core" },
    ],
  },
] as const;

export const grayboeUmcFilms: BrandFilm[] = [
  {
    title: "Introducing the Universal Mini Chassis",
    url: "https://www.youtube.com/watch?v=-jtm-PEKtAs",
    description: "What the UMC is, from Grayboe.",
  },
  {
    title: "UMC installation",
    url: "https://www.youtube.com/watch?v=YsdcQuFaVnE",
    description: "Fitting the Universal Mini Chassis.",
  },
  {
    title: "Rem 700 UMC installation",
    url: "https://www.youtube.com/watch?v=MJ3JV5OFaTo",
    description: "Remington 700 and clones.",
  },
];

export function grayboeColours(modelId: string) {
  return GRAYBOE_MODELS.find((model) => model.id === modelId)?.colours ?? [];
}

export const grayboePrices = grayboeModels.map((model) => ({
  name: model.name,
  price: "Quoted in the build",
}));

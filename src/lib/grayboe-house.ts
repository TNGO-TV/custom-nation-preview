import { GRAYBOE_MODELS } from "./rifle-builder";
import type { BrandFilm } from "./catalogue";

const G = "/images/brand-photography/grayboe";

export const grayboeIntro = ["American stocks. Built for the hill."] as const;

export const grayboeUmc = {
  title: "Universal Mini Chassis",
  copy: [] as string[],
  image: `${G}/eagle-detail-a.jpg`,
  moreHref: "#umc-videos",
};

export const grayboeModels = [
  {
    id: "flagstaff",
    name: "Flagstaff",
    intro: "Hunting stock.",
    film: {
      title: "The Flagstaff",
      url: "https://www.youtube.com/watch?v=erb2nUCVGmo",
      description: "Grayboe Flagstaff",
    },
    stills: [
      { src: `${G}/flagstaff-hero.jpg`, caption: "Flagstaff" },
      { src: `${G}/flagstaff-field-a.jpg`, caption: "Field" },
      { src: `${G}/flagstaff-field-b.jpg`, caption: "Carry" },
    ],
  },
  {
    id: "phoenix-2",
    name: "Phoenix 2",
    intro: "Adjustable. Light.",
    film: {
      title: "Phoenix 2",
      url: "https://www.youtube.com/watch?v=heabYpKh-Qs",
      description: "Phoenix 2",
    },
    stills: [
      { src: `${G}/phoenix-hero.jpg`, caption: "Phoenix 2" },
      { src: `${G}/phoenix-field-a.jpg`, caption: "Field" },
      { src: `${G}/phoenix-bench.jpg`, caption: "Bench" },
    ],
  },
  {
    id: "halo",
    name: "Halo",
    intro: "Long-range hunting.",
    film: {
      title: "Halo",
      url: "https://www.youtube.com/watch?v=OenwxCAI6OY",
      description: "Halo",
    },
    stills: [
      { src: `${G}/halo-hero.jpg`, caption: "Halo" },
      { src: `${G}/halo-field-a.jpg`, caption: "Field" },
      { src: `${G}/halo-field-b.jpg`, caption: "Glass" },
    ],
  },
  {
    id: "core",
    name: "The Core",
    intro: "Rigid. True.",
    film: {
      title: "The Core",
      url: "https://www.youtube.com/watch?v=ptymm-dW6Ls",
      description: "The Core",
    },
    stills: [
      { src: `${G}/eagle-hero.jpg`, caption: "Core" },
      { src: `${G}/eagle-field-a.jpg`, caption: "Field" },
      { src: `${G}/eagle-pair.jpg`, caption: "Pair" },
    ],
  },
] as const;

export const grayboeUmcFilms: BrandFilm[] = [
  {
    title: "Universal Mini Chassis",
    url: "https://www.youtube.com/watch?v=-jtm-PEKtAs",
    description: "UMC",
  },
  {
    title: "UMC installation",
    url: "https://www.youtube.com/watch?v=YsdcQuFaVnE",
    description: "Install",
  },
  {
    title: "Rem 700 UMC",
    url: "https://www.youtube.com/watch?v=MJ3JV5OFaTo",
    description: "Rem 700",
  },
];

export function grayboeColours(modelId: string) {
  return GRAYBOE_MODELS.find((model) => model.id === modelId)?.colours ?? [];
}

export const grayboePrices = grayboeModels.map((model) => ({
  name: model.name,
  price: "Quoted in the build",
}));

export const grayboeHero = `${G}/flagstaff-hero.jpg`;

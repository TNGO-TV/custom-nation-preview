import type { BrandFilm } from "./catalogue";

export const hardyIntro = [
  "In a quiet corner of New Zealand, Hardy Rifle Engineering was born from a belief that rifles should be made with as much intention as they’re carried. Built in-house, Hardy rifles are a blend of modern innovation and traditional craftsmanship, trusted by those who know the difference.",
];

export const hardyHybrid = {
  kicker: "The Hybrid",
  title: "The ultimate switch barrel rifle",
  copy: [
    "The pinnacle of modern firearm innovation combines cutting-edge engineering with uncompromising field performance. Its advanced buttress thread primary extraction feature ensures flawless cycling, while carbon-fibre construction provides the lightweight strength needed for long-range accuracy.",
    "Built for versatility, it allows effortless barrel and calibre changes, enabling shooters to adapt to any environment or mission. Precision, adaptability, and performance without compromise.",
  ],
  photos: [
    { src: "/images/brand-photography/hardy/hardy-rifle-hybrid-custom-nation.jpg", caption: "The Hybrid" },
    { src: "/images/brand-photography/hardy/hybrid-action.jpg", caption: "The Hybrid in country" },
    { src: "/images/brand-photography/hardy/hybrid-alpine.jpg", caption: "Alpine country" },
    { src: "/images/hardy-media/hardy-hero.jpg", caption: "Hardy in the ferns" },
    { src: "/images/brand-photography/hardy/hybrid-forest.jpg", caption: "In country" },
    { src: "/images/brand-photography/hardy/hybrid-studio.jpg", caption: "The Hybrid, studio" },
  ],
  features: [
    {
      title: "Next level adjustability",
      line: "Cutting-edge engineering with uncompromising field performance.",
    },
    {
      title: "Multi-caliber capability",
      line: "Effortless barrel and calibre changes, so the rifle can adapt to the country.",
    },
    {
      title: "Carbon fiber stock",
      line: "Carbon-fibre construction. Lightweight strength for long-range accuracy.",
    },
  ],
};

export const hardyModels = [
  {
    id: "project-x",
    name: "Project X",
    copy: "Simple. There's nothing else out there that contains all the features that we wanted from a rifle of this kind. We wanted to use our cutting-edge Hybrid technology but incorporate it into a simplified version without the interchangeable barrel feature.",
    image: "/images/brand-photography/hardy/hardy-rifle-project-x-custom-nation.jpg",
  },
  {
    id: "project-x-hunter",
    name: "Project X Hunter",
    copy: "Purpose-built for hunters who value accuracy, dependability, and weight, it is the lightest rifle we produce, perfect for long days in the field and challenging terrain. The Project X Hunter combines proven engineering with a streamlined, weight-conscious build for unmatched handling and performance in a conventional hunting platform.",
    image: "/images/brand-photography/hardy/hardy-rifle-project-x-hunter-custom-nation.jpg",
  },
  {
    id: "project-x-carbon-hunter",
    name: "Project X Carbon Hunter",
    copy: "Born from the same spirit of innovation and precision that defined our previous rifles. This rifle refines these strengths into a rifle purpose-built for traditional hunting applications, delivering a firearm that is both rooted in our legacy and suited to real hunting environments.",
    image: "/images/brand-photography/hardy/hardy-rifle-project-x-carbon-hunter-custom-nation.jpg",
  },
];

export const hardyFactoryFilms: BrandFilm[] = [
  {
    title: "From CAD to finished product",
    url: "https://www.youtube.com/watch?v=u6SYz10buv0",
    description: "How a Hardy is designed and built in Palmerston North.",
  },
  {
    title: "Assembling the Project X Carbon Hunter",
    url: "https://www.youtube.com/watch?v=xLmQxa2EOck",
    description: "Factory assembly of Hardy’s lightest rifle.",
  },
  {
    title: "Gauging a Hardy bolt head",
    url: "https://www.youtube.com/watch?v=DSQniEPrPi0",
    description: "The shop standard, on the bench.",
  },
  {
    title: "Quality control test firing",
    url: "https://www.youtube.com/watch?v=NuvbFyMvT3I",
    description: "Function and accuracy, from the Hardy floor.",
  },
];

export const hardyClassFilms: BrandFilm[] = [
  {
    title: "Ian’s three fundamentals",
    url: "https://www.youtube.com/watch?v=mcPTmOevm5s",
    description: "Class Hardy with Ian Hughes. Body position, firing hand, trigger control.",
  },
  {
    title: "Find bullet velocity without a chronograph",
    url: "https://www.youtube.com/watch?v=hPpoKgJZ4dE",
    description: "Class Hardy. Tightening groups at long range.",
  },
  {
    title: "Hybrid walkthrough",
    url: "https://www.youtube.com/watch?v=RjjRXvW_jSs",
    description: "A Class Hardy look at the switch-barrel rifle.",
  },
  {
    title: "Hybrid barrel swap",
    url: "https://www.youtube.com/watch?v=vdXuhS38pPU",
    description: "Class Hardy. Change the barrel, then re-zero.",
  },
];

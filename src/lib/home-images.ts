/**
 * Every picture on the public homepage, in one place.
 * Brand tiles use the exact files placed in Figma "Homepage • Desktop" (346:490, Our brands), 12 Oct 2026.
 * `alt` is written for search engines and screen readers; keep it when swapping the file.
 */
export type HomeImage = { src: string | null; alt: string; width: number; height: number };

const photo = (src: string, alt: string, width = 2400, height = 1350): HomeImage => ({ src, alt, width, height });

export const HOME_IMAGES = {
  brands: {
    hardy: photo("/images/brand-photography/hardy/hybrid-studio.jpg", "Hardy Hybrid rifle, studio", 1600, 1067),
    grayboe: photo("/images/brand-photography/grayboe/halo-field.jpg", "Grayboe Halo stock in the field", 1800, 1201),
    kroseg: photo("/images/brand-heroes/kroseg-rifle-stocks.jpeg", "Kroseg Precision carbon-fibre rifle stock"),
    mdt: photo("/images/brands/mdt/lss/LSS-GEN3-Competitor3.jpeg", "MDT LSS GEN 3 Competitors Kit rifle on a tripod", 1920, 1080),
    "american-rifle-company": photo("/images/arc/coup-de-grace-render-f.png", "American Rifle Company Coup de Grâce action", 1920, 1080),
    "international-barrels": photo("/images/brand-heroes/ibi-precision-systems.jpeg", "IBI Precision Systems action close up"),
    voere: photo("/images/brand-heroes/voere-rifles.jpeg", "VOERE precision rifles on the range"),
    "hst-mechanik": photo("/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg", "Shooter behind an HST Mechanik rifle", 1700, 909),
    "falcon-optics": photo("/images/brand-photography/falcon/falcon-s10i-leaves-custom-nation.jpg", "Shooter prone with a Falcon riflescope", 2400, 1546),
  },
} as const;

export type HomeBrandSlug = keyof typeof HOME_IMAGES.brands;

/**
 * Every picture on the public homepage, in one place.
 * `src: null` = slot built, image still to be supplied (Jonathan picks the full-size originals).
 * `alt` is written for search engines and screen readers; keep it when swapping the file.
 */
export type HomeImage = { src: string | null; alt: string; width: number; height: number };

const slot = (alt: string, width = 1600, height = 1000): HomeImage => ({ src: null, alt, width, height });

export const HOME_IMAGES = {
  brands: {
    hardy: slot("Hardy Rifle Engineering hunting rifle in the field"),
    grayboe: slot("Grayboe rifle stock on a precision rifle"),
    kroseg: slot("Kroseg Precision carbon-fibre rifle stock"),
    mdt: slot("MDT chassis system on a precision rifle"),
    "american-rifle-company": slot("American Rifle Company action and Xylo chassis"),
    "international-barrels": slot("IBI Precision Systems barrel and Deuce action"),
    voere: slot("VOERE precision rifles on the range"),
    "hst-mechanik": slot("HST Mechanik A30 short action"),
    "falcon-optics": slot("Falcon Optical Systems riflescope"),
  },
} as const;

export type HomeBrandSlug = keyof typeof HOME_IMAGES.brands;

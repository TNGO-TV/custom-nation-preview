// @ts-check
/**
 * Builder field → company-2 Books default_code.
 * Codes are the 2026-09-26 Odoo read. Do not add a code that was not on that list.
 * Hardy blanks, Falcon X40iA, and MDT DRT are verified Books products, and this
 * builder does not select them, so they stay off the matrix.
 */

/** @typedef {{ brandSlug: string, label: string, name: string, defaultCode: string }} MatrixPriceSeed */

/** Grayboe Flagstaff colour id → default_code. */
export const FLAGSTAFF_COLOUR_CODES = {
  black: "FS1-UMC-BLK",
  timber: "FS1-UMC-TIM",
  sonoran: "FS1-UMC-SON",
  alpine: "FS1-UMC-ALP",
  pine: "FS1-UMC-PIN",
};

/**
 * ARC Xylo hand + action length → Rem 700 chassis code.
 * Keys are the builder's exact "Length|Hand" values.
 */
export const XYLO_HAND_LENGTH_CODES = {
  "Short|Right": "M12-R700SR",
  "Short|Left": "M12-R700SL",
  "Long|Right": "M12-R700LR",
  "Long|Left": "M12-R700LL",
};

/**
 * @param {unknown} colour
 * @returns {string | null}
 */
export function flagstaffDefaultCode(colour) {
  if (
    typeof colour !== "string" ||
    !Object.hasOwn(FLAGSTAFF_COLOUR_CODES, colour)
  )
    return null;
  return FLAGSTAFF_COLOUR_CODES[
    /** @type {keyof typeof FLAGSTAFF_COLOUR_CODES} */ (colour)
  ];
}

/**
 * @param {unknown} actionLength
 * @param {unknown} actionHand
 * @returns {string | null}
 */
export function xyloDefaultCode(actionLength, actionHand) {
  if (typeof actionLength !== "string" || typeof actionHand !== "string")
    return null;
  const key = `${actionLength}|${actionHand}`;
  if (!Object.hasOwn(XYLO_HAND_LENGTH_CODES, key)) return null;
  return XYLO_HAND_LENGTH_CODES[
    /** @type {keyof typeof XYLO_HAND_LENGTH_CODES} */ (key)
  ];
}

/** Every default_code this matrix can emit. */
export function matrixDefaultCodes() {
  return [
    ...Object.values(FLAGSTAFF_COLOUR_CODES),
    ...Object.values(XYLO_HAND_LENGTH_CODES),
  ];
}

/**
 * @param {string} brandSlug
 * @param {string} label
 * @param {string} defaultCode
 * @returns {MatrixPriceSeed}
 */
function seed(brandSlug, label, defaultCode) {
  return { brandSlug, label, name: label, defaultCode };
}

/**
 * Matrix codes that are not already a brand-tile seed.
 * `name` is a local label. A Books row name replaces it when the price is read.
 */
export function matrixPriceSeeds() {
  return [
    seed("grayboe", "Grayboe Flagstaff timber", "FS1-UMC-TIM"),
    seed("grayboe", "Grayboe Flagstaff sonoran", "FS1-UMC-SON"),
    seed("grayboe", "Grayboe Flagstaff alpine", "FS1-UMC-ALP"),
    seed("grayboe", "Grayboe Flagstaff pine", "FS1-UMC-PIN"),
    seed("american-rifle-company", "ARC Xylo short left", "M12-R700SL"),
    seed("american-rifle-company", "ARC Xylo long right", "M12-R700LR"),
    seed("american-rifle-company", "ARC Xylo long left", "M12-R700LL"),
  ];
}

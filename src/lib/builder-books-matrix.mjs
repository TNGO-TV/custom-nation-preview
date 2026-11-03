// @ts-check
/**
 * Builder field → company-2 Books default_code.
 * Flagstaff and Xylo: 2026-09-26 product list read.
 * Halo, Core, Phoenix length+colour, Falcon S40/T50/Endura: 2026-09-27 company-2 read.
 * Do not add a code that was not on those lists.
 * Hardy stocks, hardy-can, ARC CDG, IBI HMB, HST, Eagle, Falcon X40iA,
 * and MDT DRT stay off this matrix.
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

/** Grayboe Halo colour id → default_code. No pine in the builder. */
export const HALO_COLOUR_CODES = {
  black: "HALO1-UMC-BLK",
  timber: "HALO1-UMC-TIM",
  sonoran: "HALO1-UMC-SON",
  alpine: "HALO1-UMC-ALP",
};

/** Grayboe Core colour id → default_code. */
export const CORE_COLOUR_CODES = {
  dune: "CORE1-UMC-CDUN",
  gap: "CORE1-UMC-CGAP",
  orange: "CORE1-UMC-CHO",
  ranger: "CORE1-UMC-FRG",
  kodiak: "CORE1-UMC-FKB",
  gunner: "CORE1-UMC-FGG",
};

/**
 * Phoenix 2 action length → code prefix.
 * Short is the SA chassis. Long is the LA chassis.
 */
export const PHOENIX_LENGTH_PREFIXES = {
  Short: "PHX105",
  Long: "PHX205",
};

/** Phoenix 2 colour id → suffix. Same suffix on both lengths. */
export const PHOENIX_COLOUR_SUFFIXES = {
  "black-web": "10",
  "olive-web": "11",
  "tan-web": "12",
  woodland: "31",
  orange: "49",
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

/** Catalog accessory id → default_code. hardy-can is intentionally absent. */
export const ACCESSORY_CODES = {
  "falcon-s40": "S40iB",
  "falcon-t50": "T50iB",
  "falcon-endura": "S1003",
};

/**
 * @param {Readonly<Record<string, string>>} codes
 * @param {unknown} key
 * @returns {string | null}
 */
function codeAt(codes, key) {
  if (typeof key !== "string" || !Object.hasOwn(codes, key)) return null;
  return codes[key];
}

/**
 * @param {unknown} colour
 * @returns {string | null}
 */
export function flagstaffDefaultCode(colour) {
  return codeAt(FLAGSTAFF_COLOUR_CODES, colour);
}

/**
 * @param {unknown} colour
 * @returns {string | null}
 */
export function haloDefaultCode(colour) {
  return codeAt(HALO_COLOUR_CODES, colour);
}

/**
 * @param {unknown} colour
 * @returns {string | null}
 */
export function coreDefaultCode(colour) {
  return codeAt(CORE_COLOUR_CODES, colour);
}

/**
 * Phoenix 2. Null when length or colour is missing or unknown.
 * @param {unknown} actionLength
 * @param {unknown} colour
 * @returns {string | null}
 */
export function phoenixDefaultCode(actionLength, colour) {
  const prefix = codeAt(PHOENIX_LENGTH_PREFIXES, actionLength);
  const suffix = codeAt(PHOENIX_COLOUR_SUFFIXES, colour);
  if (!prefix || !suffix) return null;
  return `${prefix}-${suffix}`;
}

/**
 * @param {unknown} actionLength
 * @param {unknown} actionHand
 * @returns {string | null}
 */
export function xyloDefaultCode(actionLength, actionHand) {
  if (typeof actionLength !== "string" || typeof actionHand !== "string")
    return null;
  return codeAt(XYLO_HAND_LENGTH_CODES, `${actionLength}|${actionHand}`);
}

/**
 * @param {unknown} id
 * @returns {string | null}
 */
export function accessoryDefaultCode(id) {
  return codeAt(ACCESSORY_CODES, id);
}

/** Every Phoenix length × colour code this matrix can emit. */
export function phoenixDefaultCodes() {
  /** @type {string[]} */
  const codes = [];
  for (const prefix of Object.values(PHOENIX_LENGTH_PREFIXES)) {
    for (const suffix of Object.values(PHOENIX_COLOUR_SUFFIXES)) {
      codes.push(`${prefix}-${suffix}`);
    }
  }
  return codes;
}

/** Every default_code this matrix can emit. */
export function matrixDefaultCodes() {
  return [
    ...Object.values(FLAGSTAFF_COLOUR_CODES),
    ...Object.values(HALO_COLOUR_CODES),
    ...Object.values(CORE_COLOUR_CODES),
    ...phoenixDefaultCodes(),
    ...Object.values(XYLO_HAND_LENGTH_CODES),
    ...Object.values(ACCESSORY_CODES),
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
 * @param {string} brandSlug
 * @param {string} label
 * @param {Readonly<Record<string, string>>} codes
 * @returns {MatrixPriceSeed[]}
 */
function colourSeeds(brandSlug, label, codes) {
  return Object.entries(codes).map(([colour, defaultCode]) =>
    seed(brandSlug, `${label} ${colour}`, defaultCode),
  );
}

/**
 * Matrix codes that are not already a brand-tile seed.
 * `name` is a local label. A Books row name replaces it when the price is read.
 */
export function matrixPriceSeeds() {
  /** @type {MatrixPriceSeed[]} */
  const phoenix = [];
  for (const [length, prefix] of Object.entries(PHOENIX_LENGTH_PREFIXES)) {
    for (const [colour, suffix] of Object.entries(PHOENIX_COLOUR_SUFFIXES)) {
      phoenix.push(
        seed(
          "grayboe",
          `Grayboe Phoenix 2 ${length} ${colour}`,
          `${prefix}-${suffix}`,
        ),
      );
    }
  }
  return [
    seed("grayboe", "Grayboe Flagstaff timber", "FS1-UMC-TIM"),
    seed("grayboe", "Grayboe Flagstaff sonoran", "FS1-UMC-SON"),
    seed("grayboe", "Grayboe Flagstaff alpine", "FS1-UMC-ALP"),
    seed("grayboe", "Grayboe Flagstaff pine", "FS1-UMC-PIN"),
    seed("american-rifle-company", "ARC Xylo short left", "M12-R700SL"),
    seed("american-rifle-company", "ARC Xylo long right", "M12-R700LR"),
    seed("american-rifle-company", "ARC Xylo long left", "M12-R700LL"),
    ...colourSeeds("grayboe", "Grayboe Halo", HALO_COLOUR_CODES),
    ...colourSeeds("grayboe", "Grayboe Core", CORE_COLOUR_CODES),
    ...phoenix,
    seed("falcon-optics", "Falcon S40i+", "S40iB"),
    seed("falcon-optics", "Falcon T50i+", "T50iB"),
    seed("falcon-optics", "Falcon Endura S10i+", "S1003"),
  ];
}

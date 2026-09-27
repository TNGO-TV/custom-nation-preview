/**
 * Typed facade for the builder → company-2 Books code matrix.
 */
import {
  ACCESSORY_CODES as ACCESSORIES,
  CORE_COLOUR_CODES as CORE,
  FLAGSTAFF_COLOUR_CODES as FLAGSTAFF,
  HALO_COLOUR_CODES as HALO,
  PHOENIX_COLOUR_SUFFIXES as PHOENIX_COLOURS,
  PHOENIX_LENGTH_PREFIXES as PHOENIX_LENGTHS,
  XYLO_HAND_LENGTH_CODES as XYLO,
  accessoryDefaultCode as accessoryCode,
  coreDefaultCode as coreCode,
  flagstaffDefaultCode as flagstaffCode,
  haloDefaultCode as haloCode,
  matrixDefaultCodes as matrixCodes,
  matrixPriceSeeds as matrixSeeds,
  phoenixDefaultCode as phoenixCode,
  phoenixDefaultCodes as phoenixCodes,
  xyloDefaultCode as xyloCode,
} from "./builder-books-matrix.mjs";

export const FLAGSTAFF_COLOUR_CODES = FLAGSTAFF as Readonly<
  Record<string, string>
>;
export const HALO_COLOUR_CODES = HALO as Readonly<Record<string, string>>;
export const CORE_COLOUR_CODES = CORE as Readonly<Record<string, string>>;
export const PHOENIX_LENGTH_PREFIXES = PHOENIX_LENGTHS as Readonly<
  Record<string, string>
>;
export const PHOENIX_COLOUR_SUFFIXES = PHOENIX_COLOURS as Readonly<
  Record<string, string>
>;
export const XYLO_HAND_LENGTH_CODES = XYLO as Readonly<Record<string, string>>;
export const ACCESSORY_CODES = ACCESSORIES as Readonly<Record<string, string>>;

export type MatrixPriceSeed = {
  brandSlug: string;
  label: string;
  name: string;
  defaultCode: string;
};

export function flagstaffDefaultCode(colour: string): string | null {
  return flagstaffCode(colour) as string | null;
}

export function haloDefaultCode(colour: string): string | null {
  return haloCode(colour) as string | null;
}

export function coreDefaultCode(colour: string): string | null {
  return coreCode(colour) as string | null;
}

export function phoenixDefaultCode(
  actionLength: string,
  colour: string,
): string | null {
  return phoenixCode(actionLength, colour) as string | null;
}

export function xyloDefaultCode(
  actionLength: string,
  actionHand: string,
): string | null {
  return xyloCode(actionLength, actionHand) as string | null;
}

export function accessoryDefaultCode(id: string | undefined): string | null {
  return accessoryCode(id) as string | null;
}

export function phoenixDefaultCodes(): string[] {
  return phoenixCodes() as string[];
}

export function matrixDefaultCodes(): string[] {
  return matrixCodes() as string[];
}

export function matrixPriceSeeds(): MatrixPriceSeed[] {
  return matrixSeeds() as MatrixPriceSeed[];
}

/**
 * Typed facade for the builder → company-2 Books code matrix.
 */
import {
  FLAGSTAFF_COLOUR_CODES as FLAGSTAFF,
  XYLO_HAND_LENGTH_CODES as XYLO,
  flagstaffDefaultCode as flagstaffCode,
  matrixDefaultCodes as matrixCodes,
  matrixPriceSeeds as matrixSeeds,
  xyloDefaultCode as xyloCode,
} from "./builder-books-matrix.mjs";

export const FLAGSTAFF_COLOUR_CODES = FLAGSTAFF as Readonly<
  Record<string, string>
>;
export const XYLO_HAND_LENGTH_CODES = XYLO as Readonly<Record<string, string>>;

export type MatrixPriceSeed = {
  brandSlug: string;
  label: string;
  name: string;
  defaultCode: string;
};

export function flagstaffDefaultCode(colour: string): string | null {
  return flagstaffCode(colour) as string | null;
}

export function xyloDefaultCode(
  actionLength: string,
  actionHand: string,
): string | null {
  return xyloCode(actionLength, actionHand) as string | null;
}

export function matrixDefaultCodes(): string[] {
  return matrixCodes() as string[];
}

export function matrixPriceSeeds(): MatrixPriceSeed[] {
  return matrixSeeds() as MatrixPriceSeed[];
}

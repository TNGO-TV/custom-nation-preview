import type { RifleBuild } from "@/lib/rifle-builder";

export type RifleQuoteLine = { stepKey: string; name: string };

/** Same JSON body `/customise` posts to company-2 `/api/quote`. */
export function rifleQuoteRequestBody(input: {
  build: RifleBuild;
  lines: RifleQuoteLine[];
  specFamily: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  message: string;
  website: string;
  startedAt: number;
  /** Must be the real checkbox value — server rejects create when this is not true. */
  acceptTerms: boolean;
}) {
  return {
    build: input.build,
    lines: input.lines,
    specFamily: input.specFamily,
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
    city: input.city,
    message: input.message,
    website: input.website,
    startedAt: input.startedAt,
    acceptTerms: input.acceptTerms === true,
  };
}

import data from "./sales-page-data.json";

export type SalesPageLayout = {
  slug: string;
  template: "offer-grid";
  title: string;
  description: string;
  emptyBody: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
};

export const salesPage = data as SalesPageLayout;

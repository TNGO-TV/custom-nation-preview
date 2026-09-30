/** Drive pack → public/images/configurator filenames.
 * Copy the Drive files onto the VPS using these exact lowercase names.
 * HNT26 FDE is not in this map — removed on purpose.
 */
const IMG = "/images/configurator";

export const photo = (file: string) => `${IMG}/${file}`;

export const ST = {
  grayboe: photo("st-01-grayboe.png"),
  kroseg: photo("st-02-kroseg-precision.png"),
  arc: photo("st-03-american-rifle-company.png"),
  mdt: photo("st-04-mdt.png"),
} as const;

export const GB = {
  flagstaff: photo("gb-01-grayboe-flagstaff.png"),
  halo: photo("gb-02-grayboe-halo.png"),
  phoenix2: photo("gb-03-grayboe-phoenix-2.png"),
  core: photo("gb-04-grayboe-core.png"),
} as const;

export const GB_COLOUR = {
  flagstaffAlpine: photo("grayboe-flagstaff-alpine.png"),
  flagstaffBlack: photo("grayboe-flagstaff-black.png"),
  flagstaffPine: photo("grayboe-flagstaff-pine.png"),
  flagstaffSonoran: photo("grayboe-flagstaff-sonoran.png"),
  flagstaffTimber: photo("grayboe-flagstaff-timber-camo.png"),
  haloAlpine: photo("halo-alpine.png"),
  haloBlack: photo("halo-black.png"),
  haloSonoran: photo("halo-sonoran.png"),
  haloTimber: photo("halo-timber.png"),
  phoenixBlackGray: photo("grayboe-phoenix-2-black-with-gray-webbing.webp"),
  phoenixGrayBlack: photo("grayboe-phoenix-2-gray-black-webbing.webp"),
  phoenixTanBlack: photo("grayboe-phoenix-2-tan-black-webbing.webp"),
  phoenixWoodland: photo("grayboe-phoenix-2-woodland-camo.webp"),
  coreGap: photo("core-carbon-gap-camo.png"),
  coreOrange: photo("core-carbon-hunter-orange-camo.png"),
  coreZombie: photo("core-carbon-zombie-green-camo.png"),
  coreForged: photo("core-forged-carbon.png"),
  coreGunner: photo("core-gunner-gray.png"),
} as const;

export const HY = {
  hunter: photo("hy-01-kroseg-precision-hunter.png"),
  competition: photo("hy-02-kroseg-precision-competition.png"),
  tactical: photo("hy-03-kroseg-precision-tactical.png"),
} as const;

export const HY_COLOUR = {
  carbonBlack: photo("kroseg-carbon-black.png"),
  hybrid: photo("kroseg-hybrid.png"),
  tundra: photo("kroseg-tundra.png"),
  forest: photo("kroseg-forest.png"),
} as const;

export const AC = {
  arc: photo("ac-01-american-rifle-company.png"),
  ibi: photo("ac-02-ibi-bolt-actions.png"),
  hst: photo("ac-03-hst-tecnik-germany.png"),
  terminus: photo("ac-04-terminus-actions.png"),
  lonePeak: photo("ac-05-lone-peak-arms.png"),
} as const;

export const AM = {
  coupDeGrace: photo("am-01-american-rifle-company-coup-de-grace.png"),
  hmbTactical: photo("am-02-ibi-hmb-tactical.png"),
  hstBoltA: photo("am-03-hst-bolt-action.png"),
  hstBoltB: photo("am-04-hst-bolt-action.png"),
  terminusZeus: photo("am-05-terminus-zeus.png"),
  terminusApollo: photo("am-06-terminus-apollo.png"),
  lonePeakFuzion: photo("am-07-lone-peak-arms-fuzion.png"),
  lonePeakRazor: photo("am-08-lone-peak-arms-razor.png"),
} as const;

export const BR = {
  ibi: photo("br-01-ibi-precision-systems.png"),
  lothar: photo("br-02-lothar-walther.png"),
} as const;

export const TR = {
  triggertech: photo("tr-01-triggertech-triggers.png"),
  timney: photo("tr-02-timney-triggers.png"),
  bix: photo("tr-03-bix-n-andy-triggers.png"),
} as const;

export const TM = {
  special: photo("tm-01-triggertech-special.png"),
  roughDiamond: photo("tm-02-triggertech-rough-diamond.png"),
  diamond: photo("tm-03-triggertech-diamond.png"),
  tacsportPro: photo("tm-04-bix-n-andy-tacspport-pro.png"),
  proX: photo("tm-05-bix-n-andy-pro-x.png"),
  competition: photo("tm-06bix-n-andy-competition.png"),
  barnard: photo("tm-07-bix-n-andy-barnard-competition-bench-rest.png"),
  calvinElite: photo("tm-08-timney-triggers-calvin-elite.png"),
  hit: photo("tm-09-timney-trigger-hit.png"),
} as const;

export const MD = {
  eliteTitaniumBlue: photo("md-01-c03acc-elite-titanium-blue.png"),
  eliteFde: photo("md-01-co2-elite-chassis-fde.png"),
  eliteBlack: photo("md-01-co3-elite-chassis-black.png"),
  premierBlack: photo("md-02-c01-premier-chassis-black.png"),
  premierFde: photo("md-02-co2-premier-gen-2-fde.png"),
  premierCharcoal: photo("md-02-co3-premier-gen-2-charcoal-green.png"),
  hnt26Black: photo("md-03-co1-hnt26-black-carbon-fibre.png"),
  hnt26Cobalt: photo("md-03-co2-hnt26-cobalt-green.png"),
  tmbrWalnut: photo("md-04-co1-tmbr-core-walnut.png"),
  tmbrCharcoal: photo("md-04-co2-tmbr-core-charcoal.png"),
  drtBlack: photo("md-05-co1-drt-chassis-system-black.png"),
  drtFde: photo("md-05-co2-drt-chassis-system-fde.png"),
} as const;

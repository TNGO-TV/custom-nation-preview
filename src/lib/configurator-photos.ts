/** Drive pack → public/images/configurator filenames.
 * Copy the Drive file to the VPS name on the right. Lowercase. Hyphens. No spaces.
 */
export const CFG = "/images/configurator";

export const driveCopyMap: { drive: string; vps: string; usedOn: string }[] = [
  { drive: "ST-01-Grayboe.png", vps: "st-01-grayboe.png", usedOn: "Stock brand tile" },
  { drive: "ST-02-Kroseg Precision.png", vps: "st-02-kroseg-precision.png", usedOn: "Stock brand tile + Kroseg house logo" },
  { drive: "ST-03-American-Rifle-Company.png", vps: "st-03-american-rifle-company.png", usedOn: "Stock brand tile" },
  { drive: "ST-04-MDT.png", vps: "st-04-mdt.png", usedOn: "Stock brand tile" },

  { drive: "GB-01-Grayboe-Flagstaff.png", vps: "gb-01-grayboe-flagstaff.png", usedOn: "Grayboe Flagstaff model" },
  { drive: "GB-02-Grayboe-Halo.png", vps: "gb-02-grayboe-halo.png", usedOn: "Grayboe Halo model" },
  { drive: "GB-03-Grayboe-Phoenix-2.png", vps: "gb-03-grayboe-phoenix-2.png", usedOn: "Grayboe Phoenix 2 model" },
  { drive: "GB-04-Grayboe-Core.png", vps: "gb-04-grayboe-core.png", usedOn: "Grayboe Core model" },

  { drive: "GRAYBOE-Flagstaff-Alpine.png", vps: "grayboe-flagstaff-alpine.png", usedOn: "Flagstaff colour" },
  { drive: "grayboe-Flagstaff-Black.png", vps: "grayboe-flagstaff-black.png", usedOn: "Flagstaff colour" },
  { drive: "grayboe-Flagstaff-pine.png", vps: "grayboe-flagstaff-pine.png", usedOn: "Flagstaff colour" },
  { drive: "grayboe-Flagstaff-sonoran.png", vps: "grayboe-flagstaff-sonoran.png", usedOn: "Flagstaff colour" },
  { drive: "grayboe-Flagstaff-Timber-Camo.png", vps: "grayboe-flagstaff-timber-camo.png", usedOn: "Flagstaff colour" },

  { drive: "Halo alpine.png", vps: "halo-alpine.png", usedOn: "Halo colour" },
  { drive: "Halo Black.png", vps: "halo-black.png", usedOn: "Halo colour" },
  { drive: "Halo sonoran.png", vps: "halo-sonoran.png", usedOn: "Halo colour" },
  { drive: "Halo Timber.png", vps: "halo-timber.png", usedOn: "Halo colour" },

  { drive: "grayboe-phoenix-2-black-with-gray-webbing - Jonathan’s MacBook Pro.webp", vps: "grayboe-phoenix-2-black-gray-webbing.webp", usedOn: "Phoenix 2 colour" },
  { drive: "grayboe-phoenix-2-gray-black-webbing - Jonathan’s MacBook Pro.webp", vps: "grayboe-phoenix-2-gray-black-webbing.webp", usedOn: "Phoenix 2 colour" },
  { drive: "grayboe-phoenix-2-tan-black-webbing.webp", vps: "grayboe-phoenix-2-tan-black-webbing.webp", usedOn: "Phoenix 2 colour" },
  { drive: "grayboe-phoenix-2-woodland-camo - Jonathan’s MacBook Pro.webp", vps: "grayboe-phoenix-2-woodland-camo.webp", usedOn: "Phoenix 2 colour" },

  { drive: "Core carbon gap camo.png", vps: "core-carbon-gap-camo.png", usedOn: "Core colour" },
  { drive: "CORE CARBON HUNTER ORANGE CAMO.png", vps: "core-carbon-hunter-orange-camo.png", usedOn: "Core colour" },
  { drive: "CORE CARBON ZOMBIE GREEN CAMO.png", vps: "core-carbon-zombie-green-camo.png", usedOn: "Core colour" },
  { drive: "Core forged carbon.png", vps: "core-forged-carbon.png", usedOn: "Core colour" },
  { drive: "core gunner gray.png", vps: "core-gunner-gray.png", usedOn: "Core colour" },

  { drive: "HY-01-Kroseg-Precision-Hunter.png", vps: "hy-01-kroseg-precision-hunter.png", usedOn: "Kroseg Hunter" },
  { drive: "HY-02-Kroseg-Precision-Competition.png", vps: "hy-02-kroseg-precision-competition.png", usedOn: "Kroseg Competition" },
  { drive: "HY-03-Kroseg-Precision-Tactical.png", vps: "hy-03-kroseg-precision-tactical.png", usedOn: "Kroseg Tactical" },
  { drive: "Kroseg Carbon Black.png", vps: "kroseg-carbon-black.png", usedOn: "Kroseg colour" },
  { drive: "Kroseg Hybrid.png", vps: "kroseg-hybrid.png", usedOn: "Kroseg colour" },
  { drive: "Kroseg Tundra.png", vps: "kroseg-tundra.png", usedOn: "Kroseg colour" },
  { drive: "Kroseg Forest.png", vps: "kroseg-forest.png", usedOn: "Kroseg colour" },

  { drive: "MD-01-C03ACC-Elite-Titanium-Blue.png", vps: "md-01-c03acc-elite-titanium-blue.png", usedOn: "MDT Elite Titanium Blue" },
  { drive: "MD-01-CO2-Elite-Chassis-FDE.png", vps: "md-01-co2-elite-chassis-fde.png", usedOn: "MDT Elite FDE" },
  { drive: "MD-01-CO3-Elite-Chassis-Black.png", vps: "md-01-co3-elite-chassis-black.png", usedOn: "MDT Elite Black" },
  { drive: "MD-02-C01-Premier-Chassis-Black.png", vps: "md-02-c01-premier-chassis-black.png", usedOn: "MDT Premier Black" },
  { drive: "MD-02-CO2-Premier-Gen-2-FDE.png", vps: "md-02-co2-premier-gen-2-fde.png", usedOn: "MDT Premier FDE" },
  { drive: "MD-02-CO3-Premier-Gen-2-Charcoal-Green.png", vps: "md-02-co3-premier-gen-2-charcoal-green.png", usedOn: "MDT Premier Charcoal Green" },
  { drive: "MD-03-CO1-HNT26-Black-Carbon-Fibre.png", vps: "md-03-co1-hnt26-black-carbon-fibre.png", usedOn: "MDT HNT26 Black" },
  { drive: "MD-03-CO2-HNT26-Cobalt-Green.png", vps: "md-03-co2-hnt26-cobalt-green.png", usedOn: "MDT HNT26 Cobalt Green" },
  { drive: "MD-04-CO1-TMBR-Core-Walnut.png", vps: "md-04-co1-tmbr-core-walnut.png", usedOn: "MDT TMBR Walnut" },
  { drive: "MD-04-CO2-TMBR-Core-Charcoal.png", vps: "md-04-co2-tmbr-core-charcoal.png", usedOn: "MDT TMBR Charcoal" },
  { drive: "MD-05-CO1-DRT-Chassis-System-Black.png", vps: "md-05-co1-drt-chassis-system-black.png", usedOn: "MDT DRT Black" },
  { drive: "MD-05-CO2-DRT-Chassis-System-FDE.png", vps: "md-05-co2-drt-chassis-system-fde.png", usedOn: "MDT DRT FDE" },

  { drive: "AC-01-American-Rifle-Company.png", vps: "ac-01-american-rifle-company.png", usedOn: "Action brand" },
  { drive: "AC-02-IBI-Bolt-Actions.png", vps: "ac-02-ibi-bolt-actions.png", usedOn: "Action brand" },
  { drive: "AC-03-HST-Tecnik-Germany.png", vps: "ac-03-hst-tecnik-germany.png", usedOn: "Action brand" },
  { drive: "AC-04-Terminus-Actions.png", vps: "ac-04-terminus-actions.png", usedOn: "Action brand" },
  { drive: "AC-05-Lone-Peak-Arms.png", vps: "ac-05-lone-peak-arms.png", usedOn: "Action brand" },

  { drive: "AM-01-American-Rifle-Company-Coup-De-Grace.png", vps: "am-01-american-rifle-company-coup-de-grace.png", usedOn: "ARC Coup de Grâce" },
  { drive: "AM-02-IBI-HMB-Tactical.png", vps: "am-02-ibi-hmb-tactical.png", usedOn: "IBI HMB Tactical" },
  { drive: "AM-03-HST-Bolt-Action.png", vps: "am-03-hst-bolt-action.png", usedOn: "HST model" },
  { drive: "AM-04-HST-Bolt-Action.png", vps: "am-04-hst-bolt-action.png", usedOn: "HST model" },
  { drive: "AM-05-Terminus-Zeus.png", vps: "am-05-terminus-zeus.png", usedOn: "Terminus Zeus" },
  { drive: "AM-06-Terminus-Apollo.png", vps: "am-06-terminus-apollo.png", usedOn: "Terminus Apollo" },
  { drive: "AM-07-Lone-Peak-Arms-Fuzion.png", vps: "am-07-lone-peak-arms-fuzion.png", usedOn: "Lone Peak Fuzion" },
  { drive: "AM-08-Lone-Peak-Arms-Razor.png", vps: "am-08-lone-peak-arms-razor.png", usedOn: "Lone Peak Razor" },

  { drive: "BR-01-IBI-Precision-Systems.png", vps: "br-01-ibi-precision-systems.png", usedOn: "Barrel brand IBI" },
  { drive: "BR-02-Lothar-Walther.png", vps: "br-02-lothar-walther.png", usedOn: "Barrel brand Lothar Walther" },

  { drive: "TR-01-Triggertech-Triggers.png", vps: "tr-01-triggertech-triggers.png", usedOn: "Trigger brand" },
  { drive: "TR-02-Timney-Triggers.png", vps: "tr-02-timney-triggers.png", usedOn: "Trigger brand" },
  { drive: "TR-03-Bix-n-Andy-Triggers.png", vps: "tr-03-bix-n-andy-triggers.png", usedOn: "Trigger brand" },

  { drive: "TM-01-Triggertech-Special.png", vps: "tm-01-triggertech-special.png", usedOn: "Trigger model" },
  { drive: "TM-02-Triggertech-Rough-Diamond.png", vps: "tm-02-triggertech-rough-diamond.png", usedOn: "Trigger model" },
  { drive: "TM-03-Triggertech-Diamond.png", vps: "tm-03-triggertech-diamond.png", usedOn: "Trigger model" },
  { drive: "TM-04-Bix-n-andy-Tacspport-Pro.png", vps: "tm-04-bix-n-andy-tacsport-pro.png", usedOn: "Trigger model" },
  { drive: "TM-05-Bix-n-andy-Pro-X.png", vps: "tm-05-bix-n-andy-pro-x.png", usedOn: "Trigger model" },
  { drive: "TM-06Bix-n-Andy-Competition.png", vps: "tm-06-bix-n-andy-competition.png", usedOn: "Trigger model" },
  { drive: "TM-07-Bix-n-andy-Barnard-Competition-Bench-Rest.png", vps: "tm-07-bix-n-andy-barnard-competition-bench-rest.png", usedOn: "Trigger model" },
  { drive: "TM-08-Timney-Triggers-Calvin-Elite.png", vps: "tm-08-timney-triggers-calvin-elite.png", usedOn: "Trigger model" },
  { drive: "TM-09-Timney-Trigger-HIT.png", vps: "tm-09-timney-trigger-hit.png", usedOn: "Trigger model" },
];

export const skipDrive = [
  "desktop.ini",
  "grayboe-Flagstaff-Timber-Camo - Jonathan’s MacBook Pro.png",
];

function src(file: string) {
  return `${CFG}/${file}`;
}

export const photos = {
  stock: {
    grayboe: src("st-01-grayboe.png"),
    kroseg: src("st-02-kroseg-precision.png"),
    arc: src("st-03-american-rifle-company.png"),
    mdt: src("st-04-mdt.png"),
  },
  grayboe: {
    flagstaff: src("gb-01-grayboe-flagstaff.png"),
    halo: src("gb-02-grayboe-halo.png"),
    phoenix2: src("gb-03-grayboe-phoenix-2.png"),
    core: src("gb-04-grayboe-core.png"),
    flagstaffAlpine: src("grayboe-flagstaff-alpine.png"),
    flagstaffBlack: src("grayboe-flagstaff-black.png"),
    flagstaffPine: src("grayboe-flagstaff-pine.png"),
    flagstaffSonoran: src("grayboe-flagstaff-sonoran.png"),
    flagstaffTimber: src("grayboe-flagstaff-timber-camo.png"),
    haloAlpine: src("halo-alpine.png"),
    haloBlack: src("halo-black.png"),
    haloSonoran: src("halo-sonoran.png"),
    haloTimber: src("halo-timber.png"),
    phoenixBlackGray: src("grayboe-phoenix-2-black-gray-webbing.webp"),
    phoenixGrayBlack: src("grayboe-phoenix-2-gray-black-webbing.webp"),
    phoenixTanBlack: src("grayboe-phoenix-2-tan-black-webbing.webp"),
    phoenixWoodland: src("grayboe-phoenix-2-woodland-camo.webp"),
    coreGap: src("core-carbon-gap-camo.png"),
    coreOrange: src("core-carbon-hunter-orange-camo.png"),
    coreZombie: src("core-carbon-zombie-green-camo.png"),
    coreForged: src("core-forged-carbon.png"),
    coreGunner: src("core-gunner-gray.png"),
  },
  kroseg: {
    hunter: src("hy-01-kroseg-precision-hunter.png"),
    competition: src("hy-02-kroseg-precision-competition.png"),
    tactical: src("hy-03-kroseg-precision-tactical.png"),
    carbonBlack: src("kroseg-carbon-black.png"),
    hybrid: src("kroseg-hybrid.png"),
    tundra: src("kroseg-tundra.png"),
    forest: src("kroseg-forest.png"),
  },
  mdt: {
    eliteTitaniumBlue: src("md-01-c03acc-elite-titanium-blue.png"),
    eliteFde: src("md-01-co2-elite-chassis-fde.png"),
    eliteBlack: src("md-01-co3-elite-chassis-black.png"),
    premierBlack: src("md-02-c01-premier-chassis-black.png"),
    premierFde: src("md-02-co2-premier-gen-2-fde.png"),
    premierCharcoalGreen: src("md-02-co3-premier-gen-2-charcoal-green.png"),
    hnt26Black: src("md-03-co1-hnt26-black-carbon-fibre.png"),
    hnt26CobaltGreen: src("md-03-co2-hnt26-cobalt-green.png"),
    tmbrWalnut: src("md-04-co1-tmbr-core-walnut.png"),
    tmbrCharcoal: src("md-04-co2-tmbr-core-charcoal.png"),
    drtBlack: src("md-05-co1-drt-chassis-system-black.png"),
    drtFde: src("md-05-co2-drt-chassis-system-fde.png"),
  },
  actionBrand: {
    arc: src("ac-01-american-rifle-company.png"),
    ibi: src("ac-02-ibi-bolt-actions.png"),
    hst: src("ac-03-hst-tecnik-germany.png"),
    terminus: src("ac-04-terminus-actions.png"),
    lonePeak: src("ac-05-lone-peak-arms.png"),
  },
  actionModel: {
    coupDeGrace: src("am-01-american-rifle-company-coup-de-grace.png"),
    ibiHmbTactical: src("am-02-ibi-hmb-tactical.png"),
    hstA: src("am-03-hst-bolt-action.png"),
    hstB: src("am-04-hst-bolt-action.png"),
    terminusZeus: src("am-05-terminus-zeus.png"),
    terminusApollo: src("am-06-terminus-apollo.png"),
    lonePeakFuzion: src("am-07-lone-peak-arms-fuzion.png"),
    lonePeakRazor: src("am-08-lone-peak-arms-razor.png"),
  },
  barrel: {
    ibi: src("br-01-ibi-precision-systems.png"),
    lotharWalther: src("br-02-lothar-walther.png"),
  },
  triggerBrand: {
    triggertech: src("tr-01-triggertech-triggers.png"),
    timney: src("tr-02-timney-triggers.png"),
    bixNAndy: src("tr-03-bix-n-andy-triggers.png"),
  },
  triggerModel: {
    special: src("tm-01-triggertech-special.png"),
    roughDiamond: src("tm-02-triggertech-rough-diamond.png"),
    diamond: src("tm-03-triggertech-diamond.png"),
    tacsportPro: src("tm-04-bix-n-andy-tacsport-pro.png"),
    proX: src("tm-05-bix-n-andy-pro-x.png"),
    competition: src("tm-06-bix-n-andy-competition.png"),
    barnard: src("tm-07-bix-n-andy-barnard-competition-bench-rest.png"),
    calvinElite: src("tm-08-timney-triggers-calvin-elite.png"),
    hit: src("tm-09-timney-trigger-hit.png"),
  },
} as const;

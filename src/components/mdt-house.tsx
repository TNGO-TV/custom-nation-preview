import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";
import { youtubeId } from "@/lib/brand-editorial";
import { photos } from "@/lib/configurator-photos";
import { mdtHero, mdtProducts, type MdtProduct } from "@/lib/mdt-house";
import type { Brand } from "@/lib/catalogue";

/** Real YouTube embeds — never empty black rectangles. */
function filmEmbeds(films: MdtProduct["films"]) {
  return films.flatMap((film) => {
    const id = youtubeId(film.url);
    if (!id) return [];
    return [{ ...film, id, embed: `https://www.youtube-nocookie.com/embed/${id}` }];
  });
}

function FilmFrame({ film }: { film: ReturnType<typeof filmEmbeds>[number] }) {
  return (
    <div className="mdt-film-frame">
      <iframe
        src={film.embed}
        title={film.title || "MDT film"}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}

function MdtFilms({ product }: { product: MdtProduct }) {
  const embeds = filmEmbeds(product.films.slice(0, 2));
  if (!embeds.length) return null;
  return (
    <section className="house-films mdt-product-films" aria-label={`${product.name} films`}>
      <p className="eyebrow">
        <span className="red-line" />
        From MDT
      </p>
      <h3>Films</h3>
      <div className="mdt-film-grid">
        {embeds.map((film) => (
          <article className="mdt-film" key={film.id + film.title}>
            <FilmFrame film={film} />
            {film.title ? <h4>{film.title}</h4> : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function DrtFilmStack({ product }: { product: MdtProduct }) {
  const embeds = filmEmbeds(product.films);
  if (!embeds.length) return null;
  return (
    <div className="mdt-drt-films" aria-label={`${product.name} films`}>
      {embeds.map((film) => (
        <article className="mdt-film" key={film.id}>
          <FilmFrame film={film} />
        </article>
      ))}
    </div>
  );
}

type ChassisBenefit = { title: string; paragraphs: readonly string[] };
type ChassisSlide = { src: string; alt: string };

const CHASSIS_TABS = [
  { id: "benefits", label: "Benefits" },
  { id: "spec", label: "Specification" },
  { id: "included", label: "What's Included" },
] as const;

type ChassisTab = (typeof CHASSIS_TABS)[number]["id"];

const CHASSIS_INTRO: Record<string, readonly string[]> = {
  drt: [
    "Dead Right There. That's the only outcome you're hunting for tonight.",
    "No wind. No distractions. Just the cold, dark night and the faint shape of a hog working the fence line two hundred yards out, its signature ghosting through your thermal. You've been sitting on this field for three hours, and your legs are stiff, but the rifle at your feet hasn't asked anything of you all night.",
    "Get closer, and the ground turns to broken pasture and deadfall. A heavy rig punishes you here, every extra pound another reason to second-guess the stalk. The DRT doesn't. Magnesium construction keeps it light for the walk in, then locks down hard the second you settle into position. Fold it for the fence-line crossing. Drop into a tripod when the shot presents itself.",
    "Behind the glass, the white heat washes in and everything else drops away. No noise. No stiff knees. Just the reticle and the shape moving through your scope. The DRT's NV bridge keeps your clip-on running true to that reticle, so the crosshair and the signature are always tracking on the same spot. There's no guessing here. You settle the shot, and you send it.",
    "Dead Right There. Every time.",
  ],
  "acc-elite": [
    "BUILT TO WIN | ALL THAT'S LEFT IS TO TRAIN",
    "The ACC Elite is built for winning matches. Used by thousands of competitors worldwide, it's the #1 chassis in the PRS, backed by countless podium finishes. A full-length ARCA forend, tunable weight system, and fully adjustable ergonomics give competitors the balance, stability, and control needed to run stages efficiently and make consistent hits under pressure.",
    "It's a proven platform trusted by champions.",
  ],
  "acc-premier-gen2": [
    "An all-round refresh to the industry-defining ACC Premier. The ACC Premier GEN2 borrows improvements made with the ACC Elite, such as the taller integrated barricade stop, thicker and more rigid forend, and drilled holes along the top of the fore end to take advantage of our NV and Control Bridge system. Rimfire competition shooting is on the rise, so we made the fore end a compact 15\" long to better accommodate a wider variety of barrel sizes.",
    "An evolution of competitive shooting, the MDT ACC Premier GEN2 Chassis System offers superior precision, stability, rigidity, and customization, ensuring you have the edge needed to excel in every match.",
  ],
  hnt26: [
    "The MDT HNT26 Chassis System is our first truly purpose built hunting rifle chassis. This rifle stock provides you with all of the usual benefits that you expect from a chassis system such as v-block bedding, LOP and comb adjustment, AICS magazine compatibility etc, but weighs in starting at a mere 26oz (for our standard fixed version).",
    "The MDT HNT26 Chassis is constructed of a magnesium alloy rifle stock/base, with a carbon fiber forend, a carbon fiber pistol grip and a foam filled carbon fiber buttstock. With the increased number of hunters using ARCA tripods, we have included an option to choose a carbon fiber forend with an integral ARCA rail, as well as a foldable buttstock version for compact storage.",
    "We truly value the feedback that you have given us over the years, and we are proud to bring the MDT HNT26 Chassis System to the market, knowing that this is a product that we have all worked on together to give you the ultimate hunting rifle experience!",
  ],
  timbr: [
    "TRADITION REINFORCED",
    "The MDT TIMBR CORE is what happens when you stop choosing between beauty and performance.",
    "Crafted from solid walnut and built around our proven aluminum micro-chassis, it’s old-world style with a modern backbone. The V-block bedding system locks your action into place with zero guesswork, no bedding, no gunsmith. Just torque it down and shoot. From whitetail woods to weekend ranges, TIMBR CORE rifle stock delivers the warmth of wood and the repeatability of metal.",
  ],
};

const CHASSIS_BENEFITS: Record<string, readonly ChassisBenefit[]> = {
  drt: [
    {
      title: "NIGHT HUNTING PREPARED",
      paragraphs: [
        "The full-length 20 MOA NV bridge keeps your clip-on locked in true alignment with your riflescope. A rigid forend and bridge system keep that alignment from wandering under pressure, so your sight picture stays clean and your zero stays consistent in the dark.",
      ],
    },
    {
      title: "MORE GROUND, MORE OPPORTUNITY",
      paragraphs: [
        "A heavy chassis wears on you long before the shot ever presents itself, and tired muscles mean an elevated heart rate, shakier hold, and a harder time settling the crosshair right when it counts. Magnesium construction holds the whole system to 3.2 lbs without giving up the strength you need behind the glass, so you're steady and settled when the moment finally comes, not gassed from the walk in.",
      ],
    },
    {
      title: "ZERO ONCE.",
      paragraphs: [
        "Magnesium structure, an aluminum ARCA rail and NV bridge reinforce the forend against the flex that causes point of impact shift. Loaded on a bipod, braced on a tripod, or shooting off a bag, the zero holds.",
      ],
    },
    {
      title: "ACCESSORIES READY",
      paragraphs: [
        "A bolted-on ARCA rail, M-LOK mounting points, and offset Picatinny rail give your tripod, rangefinder, and IR laser their own dedicated space. Nothing fights for room when it's time to move fast.",
      ],
    },
  ],
  "acc-elite": [
    {
      title: "GET ON TARGET, FAST",
      paragraphs: [
        "The ACC Elite gives you the balance and recoil control to settle fast and stay locked in. Using MDT Weights, you can build a perfectly balanced rifle that naturally settles under recoil and stays on target. It's the kind of stability that buys you time and points.",
      ],
    },
    {
      title: "AN EXTENSION OF YOU",
      paragraphs: [
        "Various adjustments via the grip and buttstock enable you to fine-tune the chassis to fit you perfectly.",
        "The SRS-X Elite buttstock gives you fast, toolless cheek rest height, back, and front adjustments, as well as length-of-pull (LOP) and buttpad height, positioning you naturally behind your rifle every time.",
        "The Vertical Grip - Elite's back, front, and angle adjustments, paired with the adjustable M-LOK thumb rest let you achieve natural, comfortable, and tailored hand placement.",
      ],
    },
    {
      title: "NO FLEX. NO SHIFT. NO DOUBT",
      paragraphs: [
        "The ACC Elite gives you a platform that stays rigid under pressure. The strengthened forend, solid center base, and connector bar linking the grip to the buttstock create a chassis that does not twist or bend under recoil or when you load into a prop. The underside grip tape helps the rifle dig into barricades and bags, giving you a stable hold from the first shot to the last.",
      ],
    },
  ],
  "acc-premier-gen2": [
    {
      title: "SHORT BARREL COMPATIBLE",
      paragraphs: [
        "Features a compact 15\" forend, comfortably accommodating barrels starting at 17\".",
      ],
    },
    {
      title: "DROP-IN READY",
      paragraphs: [
        "Upgrade your rifle with ease and hit the range in no time. Simply drop your action into place and tighten two screws. No need for complicated gunsmithing.",
      ],
    },
    {
      title: "FAST TARGET AQUISITION",
      paragraphs: [
        "Balancing your competition rifle is important for finding targets quickly and landing follow-up shots. The MDT ACC Premier GEN2 is compatible with a variety of weights to help you achieve that perfect balance.",
      ],
    },
    {
      title: "THE PERFECT FIT",
      paragraphs: [
        "The ability to finely tune your hand position, cheek weld, and length of pull provides a comfortable shooting experience tailored to you. A wide array of optional accessories that expand and enhance functionality are also available.",
      ],
    },
  ],
  hnt26: [
    {
      title: "LIGHTWEIGHT PLATFORM",
      paragraphs: [
        "Manufactured using magnesium and carbon fiber, two of the highest quality, and most lightweight materials around. The HNT26 Chassis total package weights in starting at just 26oz, with the folding and ARCA options going up to approx. 31oz.",
      ],
    },
    {
      title: "COMFORT IN ALL CONDITIONS",
      paragraphs: [
        "Carbon fiber touch points on the HNT26 Chassis System not only help with weight savings, but also remove the \"cold to the touch\" feeling that can be associated with some metal materials in extreme conditions.",
      ],
    },
    {
      title: "REDUCED FELT RECOIL",
      paragraphs: [
        "The foam filled carbon buttstock helps to dampen vibration and felt recoil, improving the steadiness of your follow up shots.",
      ],
    },
    {
      title: "SNAG FREE",
      paragraphs: [
        "The HNT26 rifle stock has been designed to drastically diminish snag points. From its smoother, less aggressive shape to the seamless integration of the magazine latch into the trigger guard, every part of this chassis system was truly designed with the hunter in mind.",
      ],
    },
  ],
  timbr: [
    {
      title: "READY TO RUN",
      paragraphs: [
        "No bedding required. No custom work needed. Drop in your action and bottom metal, torque the screws, and get to the range.",
      ],
    },
    {
      title: "UNIQUE TO YOU",
      paragraphs: [
        "Every TIMBR CORE is crafted from real natural wood, so the grain, color, and finish are 100% unique. This isn’t just a rifle stock, it’s your rifle stock.",
      ],
    },
    {
      title: "MODERN ACCURACY, CLASSIC FEEL",
      paragraphs: [
        "Inside that smooth walnut exterior is an aluminum micro-chassis with V-block bedding. That means precise action fit, no flex, and repeatable groups, every time.",
      ],
    },
    {
      title: "TRADITIONAL IS UPGRADED",
      paragraphs: [
        "Ergonomic cues from our chassis systems, like refined grip angles, LOP spacers, and improved geometry, make the TIMBR CORE more comfortable to shoot, without losing the classic look and feel of a wood stock.",
      ],
    },
    {
      title: "SOAKS UP RECOIL",
      paragraphs: [
        "Wood naturally dampens felt recoil, giving you a dead-stable shot. That means spotting your trace, staying on target, and making faster follow-ups.",
      ],
    },
  ],
};

function chassisSlides(product: MdtProduct): ChassisSlide[] {
  const lifestyle = (product.lifestyle ?? []).map((photo) => ({
    src: photo.src,
    alt: photo.caption || product.name,
  }));
  if (product.id === "drt") {
    return [
      { src: photos.mdt.drtBlack, alt: "DRT Chassis System, Black" },
      { src: photos.mdt.drtFde, alt: "DRT Chassis System, FDE" },
      ...lifestyle,
    ];
  }
  if (product.id === "acc-premier-gen2") {
    return [
      { src: photos.mdt.premierBlack, alt: "ACC Premier Gen 2, Black" },
      { src: photos.mdt.premierFde, alt: "ACC Premier Gen 2, FDE" },
      { src: photos.mdt.premierCharcoalGreen, alt: "ACC Premier Gen 2, Charcoal Green" },
    ];
  }
  if (lifestyle.length) return lifestyle;
  return [{ src: product.heroImage, alt: product.heroAlt }];
}

function ChassisSlider({ label, slides }: { label: string; slides: readonly ChassisSlide[] }) {
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const frame = slides[index] ?? slides[0];
  if (!frame) return null;
  const step = (delta: number) => setIndex((current) => (current + delta + count) % count);

  return (
    <div className="mdt-chassis-slider" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="mdt-chassis-slider-frame">
        <img src={encodeURI(frame.src)} alt={frame.alt} />
        {count > 1 ? (
          <>
            <button
              type="button"
              className="mdt-chassis-slider-arrow is-prev"
              aria-label="Previous photo"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(-1)}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className="mdt-chassis-slider-arrow is-next"
              aria-label="Next photo"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(1)}
            >
              <ChevronRight size={22} />
            </button>
          </>
        ) : null}
      </div>
      <p className="mdt-chassis-slider-count">
        {index + 1} of {count}
      </p>
    </div>
  );
}

function ChassisTabs({
  product,
  benefits,
  pin = false,
}: {
  product: MdtProduct;
  benefits: readonly ChassisBenefit[];
  pin?: boolean;
}) {
  const [tab, setTab] = useState<ChassisTab>("benefits");

  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    const prefix = `${product.id}-`;
    if (!hash.startsWith(prefix)) return;
    const id = hash.slice(prefix.length);
    if (id === "benefits" || id === "spec" || id === "included") setTab(id);
  }, [product.id]);

  function selectTab(id: ChassisTab) {
    setTab(id);
  }

  function panel(id: ChassisTab, body: ReactNode) {
    if (!pin && tab !== id) return null;
    return (
      <div
        className="house-tab-panel"
        role="tabpanel"
        id={`panel-${product.id}-${id}`}
        aria-labelledby={`tab-${product.id}-${id}`}
        aria-hidden={pin && tab !== id ? true : undefined}
      >
        {body}
      </div>
    );
  }

  const panels = (
    <>
      {panel("benefits", (
        <div className="mdt-chassis-benefits">
          {benefits.map((item) => (
            <article className="mdt-chassis-benefit" key={item.title}>
              <h3>{item.title}</h3>
              {item.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </article>
          ))}
        </div>
      ))}
      {panel("spec", (
        <>
          <h3>Specifications</h3>
          <div className="mdt-spec-grid">
            {product.specs.map((group) => (
              <article key={group.title}>
                <h4>{group.title}</h4>
                <ul>
                  {group.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          {product.dimensionsImage ? (
            <figure className="mdt-dimensions">
              <img src={encodeURI(product.dimensionsImage)} alt={product.dimensionsLabel || product.name} />
              {product.dimensionsLabel ? <figcaption>{product.dimensionsLabel}</figcaption> : null}
            </figure>
          ) : null}
        </>
      ))}
      {product.included.length > 0
        ? panel("included", (
            <>
              <h3>What's Included</h3>
              <ul className="mdt-included-text">
                {product.included.map((item) => (
                  <li key={item.name}>{item.name}</li>
                ))}
              </ul>
            </>
          ))
        : null}
    </>
  );

  return (
    <section className="house-tabs mdt-product-tabs" aria-label={`${product.name} details`}>
      <div className="house-tablist" role="tablist">
        {CHASSIS_TABS.filter((item) => item.id !== "included" || product.included.length > 0).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`tab-${product.id}-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`panel-${product.id}-${item.id}`}
            className={tab === item.id ? "selected" : undefined}
            onMouseDown={pin ? (event) => event.preventDefault() : undefined}
            onClick={() => selectTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {pin ? <div className="mdt-tab-stack">{panels}</div> : panels}
    </section>
  );
}

const CHASSIS_TITLE: Record<string, string> = {
  "acc-elite": "ACC Elite Chassis",
  "acc-premier-gen2": "ACC Premier Gen 2",
  hnt26: "HNT26 Chassis",
  timbr: "TIMBR CORE",
};

function chassisTitle(product: MdtProduct) {
  return CHASSIS_TITLE[product.id] ?? product.name;
}

const FEATURE_SET = 4;
const FEATURE_HOLD_MS = 5000;

function ChassisFeatures({ features, label }: { features: MdtProduct["features"]; label: string }) {
  const pages = Math.max(1, Math.ceil(features.length / FEATURE_SET));
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (pages < 2) return;
    const timer = window.setInterval(() => {
      setPage((current) => (current + 1) % pages);
    }, FEATURE_HOLD_MS);
    return () => window.clearInterval(timer);
  }, [pages]);

  const shown = features.slice(page * FEATURE_SET, page * FEATURE_SET + FEATURE_SET);
  return (
    <div className="mdt-feature-quad" role="region" aria-label={`${label} features`}>
      {shown.map((tile) => (
        <figure className="mdt-feature-quad-tile" key={tile.src}>
          <div className="mdt-feature-quad-photo">
            <img src={encodeURI(tile.src)} alt="" />
          </div>
          <figcaption>{tile.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}

const TIMBR_METALS = [
  {
    name: "Hunting Bottom Metal",
    src: "/images/brands/mdt/timbr/HUNTING-BOTTOM-METAL.avif",
    copy: "Low profile with minimal snag points. Lockable mag latch eliminates accidental mag releases. Corrosion-resistant hardware. AICS magazine compatible.",
  },
  {
    name: "Precision Bottom Metal",
    src: "/images/brands/mdt/timbr/Precision-Bottom-Metal.avif",
    copy: "Integrated barricade stop protecting the magazine. Adjustable mag latch for fine-tuned magazine fitment. Flared magwell for quick and easy mag changes. AICS magazine compatible.",
  },
  {
    name: "Core Bottom Metal",
    src: "/images/brands/mdt/timbr/Core-Bottom-Metal.avif",
    copy: "Anodized 6061-T6 aluminum. Compatible with MDT Adjustable Mag Latch. AICS magazine compatible. Ambidextrous magazine latch.",
  },
] as const;

function TimbrAfterTabs() {
  return (
    <section className="mdt-timbr-charcoal">
      <figure className="mdt-timbr-dimensions">
        <img
          src="/images/brands/mdt/timbr/TMBR-Walnut-Dimensions.avif"
          alt="TMBR Walnut Dimensions"
        />
      </figure>
      <section className="mdt-timbr-metals" aria-label="MDT bottom metals">
        <h3>MDT BOTTOM METALS</h3>
        <p>The MDT TIMBR CORE requires a bottom metal with AICS magazine compatibility.</p>
        <div className="mdt-timbr-metal-grid">
          {TIMBR_METALS.map((metal) => (
            <article className="mdt-timbr-metal" key={metal.name}>
              <img src={encodeURI(metal.src)} alt="" />
              <h4>{metal.name}</h4>
              <p>{metal.copy}</p>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}

function ChassisProductBlock({ product }: { product: MdtProduct }) {
  const intro = CHASSIS_INTRO[product.id] ?? [];
  const benefits = CHASSIS_BENEFITS[product.id] ?? [];
  const title = chassisTitle(product);
  const tabsOnLeft = product.id === "acc-elite" || product.id === "acc-premier-gen2" || product.id === "hnt26" || product.id === "timbr";
  return (
    <section id={product.id} className={tabsOnLeft ? "mdt-product mdt-chassis mdt-chassis-tabs-left" : "mdt-product mdt-chassis"}>
      <div className="mdt-chassis-column">
        <div className="mdt-chassis-row">
          <h2 className="mdt-chassis-name">
            <span className="mdt-chassis-rule" aria-hidden="true" />
            {title}
          </h2>
          {tabsOnLeft ? (
            <>
              <div className="mdt-chassis-copy">
                {intro.map((paragraph, index) => (
                  <p
                    key={paragraph}
                    className={product.id === "timbr" && index === 0 ? "mdt-timbr-kicker" : undefined}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
              <ChassisTabs product={product} benefits={benefits} pin />
              <ChassisSlider label={title} slides={chassisSlides(product)} />
              <ChassisFeatures features={product.features} label={title} />
            </>
          ) : (
            <>
              <div className="mdt-chassis-main">
                <div className="mdt-chassis-copy">
                  {intro.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </div>
              <div className="mdt-chassis-side">
                <ChassisSlider label={title} slides={chassisSlides(product)} />
                <ChassisFeatures features={product.features} label={title} />
              </div>
            </>
          )}
        </div>
        {product.id === "drt" ? (
          <div className="mdt-drt-tab-row">
            <DrtFilmStack product={product} />
            <ChassisTabs product={product} benefits={benefits} pin />
          </div>
        ) : tabsOnLeft ? null : (
          <ChassisTabs product={product} benefits={benefits} />
        )}
        {product.id === "timbr" ? <TimbrAfterTabs /> : null}
        {product.id === "drt" ? null : <MdtFilms product={product} />}
      </div>
    </section>
  );
}

const MDT_STORY_LEAD =
  "MDT was born out of a single purpose: to provide better value and better accuracy for precision rifles. The first MDT chassis was developed from the ground up based on the needs of shooters.";

const MDT_STORY_TAGLINE = "A passion for precision & Innovation";

const MDT_STORY_BODY = [
  "Our engineers verified every function and feature based on the input from competitive shooters. The end results was a game-changing product called the TAC21 that continues to perform at the range, in the field and in competitions around the world.",
  "Today, MDT chassis, magazines and accessories are still developed the same way.",
  "We collaborate, question and verify our concepts with precision shooters from around the globe to ensure that every MDT product is designed with the same single purpose: to provide our customers with the absolute best product possible.",
] as const;

const MDT_QUOTE_MODELS = [
  "DRT Chassis System",
  "ACC Elite Chassis",
  "ACC Premier Gen 2",
  "HNT26 Chassis",
  "TIMBR CORE",
] as const;

function MdtQuote({ brandSlug }: { brandSlug: string }) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  const [model, setModel] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");

  useEffect(() => {
    if (!user) return;
    setName((current) => current || user.name || "");
    setEmail((current) => current || user.email || "");
    setMobile((current) => current || user.phone || "");
  }, [user]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!signedIn || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "mdt-house",
          brandSlug,
          specFamily: "mdt",
          fullName: name.trim(),
          email: email.trim(),
          phone: mobile.trim(),
          lines: [{ name: model, qty: 1 }],
          message: [`Model: ${model}`, `Name: ${name.trim()}`, `Email: ${email.trim()}`, `Mobile: ${mobile.trim()}`, `Note: ${note.trim()}`].join("\n"),
          acceptTerms: true,
          website: "",
        }),
      });
      const data = (await response.json()) as { ok?: boolean; id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error || "Please try again.");
      setDoneId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mdt-quote" id="quote" aria-label="Quote">
      <h2>Quote</h2>
      {doneId ? (
        <p className="mdt-quote-status" role="status">
          Quote received ({doneId.slice(0, 8).toUpperCase()}).
        </p>
      ) : (
        <form onSubmit={(event) => void submit(event)}>
          <label>
            Model
            <select value={model} required onChange={(event) => setModel(event.target.value)}>
              <option value="">Choose a model</option>
              {MDT_QUOTE_MODELS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Name
            <input value={name} required autoComplete="name" onChange={(event) => setName(event.target.value)} />
          </label>
          <label>
            Email
            <input type="email" value={email} required autoComplete="email" onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Mobile
            <input type="tel" value={mobile} required autoComplete="tel" onChange={(event) => setMobile(event.target.value)} />
          </label>
          <label>
            Note
            <textarea value={note} rows={4} onChange={(event) => setNote(event.target.value)} />
          </label>
          {signedIn ? null : (
            <p className="mdt-quote-help">
              <Link href="/account">Sign in</Link> to submit.
            </p>
          )}
          {error ? (
            <p className="mdt-quote-status" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="button red" disabled={!signedIn || loading || busy}>
            {busy ? "Sending…" : "Submit"}
          </button>
        </form>
      )}
    </section>
  );
}

const MDT_VALUES = [
  {
    title: "PURPOSEFUL",
    copy: "We do everything with a clear and defined purpose. Putting our best into each project that we’re a part of, continuously asking “How could this be better for our customer?”",
  },
  {
    title: "CAPABLE",
    copy: "We are extremely capable in our roles. It is an ongoing process of improvement, and we never stop learning",
  },
  {
    title: "LEGENDARY",
    copy: "To be Legendary is to be “celebrated or described in legend”. We go above and beyond, leaving a lasting impression in every product that we create, every customer interacted with, and every relationship we nurture.",
  },
] as const;

export function MdtHouse({ brand }: { brand: Brand }) {
  return (
    <main id="main" className="brand-house house-mdt fit-cover">
      {/* Tight Hero One — logo + copy on photography; no white mile */}
      {/* Jonathan HARD: photography-only hero — mark + short CTA; no heading/copy on photo */}
      <section className="mdt-hero-band" aria-label={brand.name}>
        <img className="mdt-hero-image" src={mdtHero.image} alt="" fetchPriority="high" />
        <div className="mdt-hero-shade" aria-hidden="true" />
        <div className="wrap mdt-hero-copy">
          <h1>MDT</h1>
          <p>Precision chassis, built for the shot.</p>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <section className="mdt-brand-story" aria-label="MDT">
          <p className="mdt-story-lead">{MDT_STORY_LEAD}</p>
          <img className="mdt-story-logo" src={mdtHero.logo} alt="MDT" />
          <p className="mdt-story-tagline">{MDT_STORY_TAGLINE}</p>
          <div className="mdt-story-body">
            {MDT_STORY_BODY.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>
        <section className="mdt-values" aria-label="How MDT works">
          <div className="mdt-values-inner">
            {MDT_VALUES.map((item) => (
              <article key={item.title}>
                <h2>{item.title}</h2>
                <p>{item.copy}</p>
              </article>
            ))}
          </div>
        </section>

        {mdtProducts.map((product) => (
          <ChassisProductBlock product={product} key={product.id} />
        ))}
        <MdtQuote brandSlug={brand.slug} />
      </div>
    </main>
  );
}

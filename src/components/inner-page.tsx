import {
  Link,
  PageIntro,
  SiteFooter,
  SiteHeader,
} from "@/components/site-chrome";

export function InnerPage({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <PageIntro number={number} title={title} description={description} />
        {number === "OUR WORLD" && (
          <section className="wrap section brand-background">
            <div>
              <div className="eyebrow">OUR STORY</div>
              <h2>
                LOCAL ROOTS.
                <br />
                WIDER PERSPECTIVES.
              </h2>
            </div>
            <div>
              <p>
                Custom Nation introduces international brands to South African
                customers from its home in Pretoria. Our portfolio brings
                together manufacturers from North America, Europe and New
                Zealand, alongside South African names.
              </p>
              <p>
                Seven exclusive partners sit at the heart of that portfolio.
                Their stories reflect different people, workshops and
                manufacturing traditions. Nine associated brands form the wider
                collection.
              </p>
              <p>
                This website is a place to explore those backgrounds and see the
                media behind the names. For current information about Custom
                Nation, speak to our team.
              </p>
              <Link className="text-link" href="/brands">
                Meet our exclusive partners
              </Link>
            </div>
          </section>
        )}
        {number === "CONNECT" && (
          <section className="wrap section brand-background">
            <div>
              <div className="eyebrow">PRETORIA · SOUTH AFRICA</div>
              <h2>CONTACT THE TEAM.</h2>
            </div>
            <div className="contact-details">
              <p>
                For general questions about Custom Nation, our brands or the new
                website, get in touch directly.
              </p>
              <a className="text-link" href="mailto:info@customnation.co.za">
                info@customnation.co.za
              </a>
              <a className="text-link" href="tel:+27686373249">
                +27 68 637 3249
              </a>
              <Link className="button red" href="/enquiries">Send a general enquiry</Link>
              <p>Please contact the team to confirm visiting arrangements.</p>
              <a
                className="text-link"
                href="https://www.instagram.com/customnationsa/"
                target="_blank"
                rel="noreferrer"
              >
                Custom Nation on Instagram
              </a>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

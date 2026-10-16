import "../styles/deferred.css";
import type { ReactNode } from "react";
import { GeneralEnquiryForm } from "@/components/general-enquiry-form";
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
  children,
}: {
  number: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <PageIntro number={number} title={title} description={description} />
        {children}
        {number === "OUR WORLD" && (
          <section className="wrap section brand-background">
            <div>
              <div className="eyebrow">The house</div>
              <h2>
                Branches across
                <br />
                South Africa.
              </h2>
            </div>
            <div>
              <p>
                Custom Nation is the South African house for exclusive manufacturers.
                Hardy, Grayboe, IBI, American Rifle Company, VOERE, HST Mechanik and
                Falcon Optical Systems sit here now. The line grows.
              </p>
              <p>
                You deal with the source. A licensed US FFL and a licensed South African
                company. We quote the rifle. A quote is not an order.
              </p>
              <Link className="button red" href="/customise">
                Build this rifle
              </Link>
            </div>
          </section>
        )}
        {number === "CONNECT" && (
          <>
          <section className="wrap section brand-background">
            <div>
              <div className="eyebrow">South Africa</div>
              <h2>Start the buy.</h2>
            </div>
            <div className="contact-details">
              <p>
                Write or call. Or open the builder and send the rifle you want quoted.
              </p>
              <a className="text-link" href="mailto:sales@customnation.co.za">
                sales@customnation.co.za
              </a>
              <a className="text-link" href="tel:+27686373249">
                +27 68 637 3249
              </a>
              <Link className="button red" href="/customise">Build this rifle</Link>
              <a className="button dark" href="#enquiry">Send a general enquiry</a>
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
          <GeneralEnquiryForm />
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

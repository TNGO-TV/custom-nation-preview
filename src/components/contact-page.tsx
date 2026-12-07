import "@/styles/contact-page.css";
import { BarHeading, HouseHero, HouseNewsletter, useHashScroll } from "@/components/house-blocks";
import { GeneralEnquiryForm } from "@/components/general-enquiry-form";
import { usePublishedContent } from "@/lib/use-published-content";

const SALES_EMAIL = "sales@customnation.co.za";
const PHONE_DISPLAY = "068 637 3249";
const PHONE_TEL = "+27686373249";
const WHATSAPP_DISPLAY = "083 922 4211";
const WHATSAPP_LINK = "https://wa.me/27839224211";

export const CONTACT_SUBJECTS = ["General", "Quote", "Go Custom", "SA–USA"];

/** Contact page from the Figma design (13 Oct 2026). Hours and visits removed at Jonathan's request. */
export function ContactPageBody() {
  useHashScroll();
  const { cmsPages } = usePublishedContent();
  const cmsContact = cmsPages?.contact;
  const title = typeof cmsContact?.title === "string" && cmsContact.title.trim() ? cmsContact.title.trim() : "Contact";
  const intro =
    typeof cmsContact?.markdown === "string" && cmsContact.markdown.trim()
      ? cmsContact.markdown.trim()
      : "Questions about a build, a quote or an order? Send us a message, call, or WhatsApp us and the team will come back to you.";
  return (
    <main id="main" className="hb-page contact-page">
      <HouseHero
        country="CUSTOM NATION"
        title={title}
        tagline="Talk to the people who build your rifle"
        cta={{ label: "Send a message", href: "/contact#enquiry" }}
        image={{ src: "/images/heroes/contact-hero-camp.jpg", alt: "Two shooters at camp with a rifle and a cooler, mountains behind" }}
      />
      <nav className="hb-index" aria-label="Contact">
        <p>CUSTOM NATION / CONTACT</p>
        <ul>
          <li>
            <a href="#enquiry">Message us</a>
          </li>
        </ul>
      </nav>
      <section className="contact-band" aria-labelledby="contact-heading">
        <div className="contact-details">
          <BarHeading id="contact-heading">GET IN TOUCH</BarHeading>
          <p className="contact-intro">{intro}</p>
          <dl className="contact-lines">
            <div>
              <dt>SALES</dt>
              <dd>
                <a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a>
              </dd>
            </div>
            <div>
              <dt>PHONE</dt>
              <dd>
                <a href={`tel:${PHONE_TEL}`}>{PHONE_DISPLAY}</a>
              </dd>
            </div>
            <div>
              <dt>WHATSAPP</dt>
              <dd>
                <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">
                  {WHATSAPP_DISPLAY} · Open WhatsApp →
                </a>
              </dd>
            </div>
          </dl>
        </div>
        <div className="contact-form-card">
          <h2>SEND US A MESSAGE</h2>
          <GeneralEnquiryForm embedded subjectOptions={CONTACT_SUBJECTS} />
        </div>
      </section>
      <HouseNewsletter />
    </main>
  );
}

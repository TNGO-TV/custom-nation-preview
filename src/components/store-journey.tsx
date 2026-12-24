import { StoreHeading } from "@/components/store-blocks";

const PARTS: Array<[title: string, text: string]> = [
  ["Order", "Add what you want to your cart, sign in with the code we send to your email and WhatsApp, and submit your order."],
  ["Invoice", "Your EFT invoice arrives by email when you confirm the order. A copy stays in your client space."],
  ["Payment", "Pay by EFT and use your invoice number as the reference, so we can match your payment."],
  ["Following your order", "Your client space shows where your order is, from payment until you have it."],
];

/** How buying from the store works, in full sentences. */
export function StoreJourney() {
  return (
    <section className="st-how" id="how-buying-works" aria-labelledby="st-how-heading">
      <StoreHeading id="st-how-heading">How buying works</StoreHeading>
      <div className="st-how-parts">
        {PARTS.map(([title, text]) => (
          <div key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <div className="st-how-check">
        <h3>Actions, barrels and rifles are checked first</h3>
        <p>Order them in the same way. Our team checks the order with you, then emails your EFT invoice. Please wait for that invoice before you pay.</p>
      </div>
    </section>
  );
}

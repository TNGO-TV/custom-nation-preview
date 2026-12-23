import { useState } from "react";
import { StoreHeading } from "@/components/store-blocks";

type Step = { name: string; text: string };
const FIRST: Step = { name: "Order", text: "Add what you want to your cart, sign in with your email and WhatsApp code, and submit your order." };
const LAST: Step[] = [
  { name: "Pay", text: "Pay by EFT and use your invoice number as the reference, so we can match your payment." },
  { name: "Follow", text: "Your client space shows where your order is, from payment until you have it." },
];
const PLAIN: Step[] = [FIRST, { name: "Invoice", text: "Your EFT invoice arrives by email as soon as you confirm the order. A copy stays in your client space." }, ...LAST];
const CHECKED: Step[] = [
  FIRST,
  { name: "Check", text: "Our team checks the order with you. Please don’t pay anything yet." },
  { name: "Invoice", text: "Once the check is done, we email your EFT invoice. A copy stays in your client space." },
  ...LAST,
];

/** How an order reaches you, one step at a time: the group store's panel (tngo.tv/shop) with Custom Nation's own way of ordering. */
export function StoreJourney() {
  const [checked, setChecked] = useState(false);
  const [at, setAt] = useState(0);
  const steps = checked ? CHECKED : PLAIN;
  const choose = (next: boolean) => {
    setChecked(next);
    setAt(0);
  };
  return (
    <section className="st-journey" id="how-buying-works" aria-labelledby="st-journey-heading">
      <div className="st-journey-head">
        <StoreHeading id="st-journey-heading">How an order reaches you</StoreHeading>
        <p>You pay by EFT from your invoice. We check orders for actions, barrels and rifles before you pay.</p>
      </div>
      <div className="st-journey-card">
        <div className="st-switch" role="group" aria-label="Kind of item">
          <button type="button" aria-pressed={!checked} onClick={() => choose(false)}>
            Parts and optics
          </button>
          <button type="button" aria-pressed={checked} onClick={() => choose(true)}>
            Actions, barrels and rifles
          </button>
        </div>
        <ol className="st-steps">
          {steps.map((step, index) => (
            <li key={step.name}>
              <button type="button" aria-current={index === at ? "step" : undefined} data-done={index < at || undefined} onClick={() => setAt(index)}>
                <span aria-hidden="true" />
                {step.name}
              </button>
            </li>
          ))}
        </ol>
        <div className="st-step" aria-live="polite">
          <h3>{steps[at].name}</h3>
          <p>{steps[at].text}</p>
        </div>
      </div>
    </section>
  );
}

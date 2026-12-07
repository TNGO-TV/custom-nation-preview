/**
 * Mandatory pre-confirmation Order & Import Acknowledgment (approved by Jonathan, 6 Dec 2026).
 * Rendered prominently on /terms and required before accepting any quote or confirming a Store order.
 */
export const ORDER_TERMS_VERSION = "2026-12-06";

export const ORDER_TERMS_HEADING = "BEFORE CONFIRMING AND PAYING FOR YOUR ORDER, YOU ACKNOWLEDGE:";

export type OrderTermsItem = {
  number: string;
  text: string;
  subitems?: Array<{ label: string; text: string }>;
};

export const ORDER_TERMS_ITEMS: readonly OrderTermsItem[] = [
  {
    number: "1",
    text: "Custom Nation (Pty) Ltd represents a number of brands and has export licences approved in both USA, Canada and Europe for any product we promote.",
  },
  {
    number: "2",
    text: "By Accepting this quote you acknowledge the following:",
    subitems: [
      {
        label: "a",
        text: "That import permits are not controlled by our company.",
      },
      {
        label: "b",
        text: "That Custom Nation and all subsidiaries & partners are not responsible for any delays in the provision of import permits. This function is the sole responsibility of the South African Police Service (SAPS).",
      },
      {
        label: "c",
        text: "That the Custom Nation, its affiliates, partners & subsidiaries will not accept liability, be responsible for, or be accountable to any client who suffers a delay in the delivery of their purchased product due to the delay in provision of import permits by the SAPS.",
      },
      {
        label: "d",
        text: "That once a quote is accepted and paid that no refunds are provided until the product has arrived in South Africa and has been sold to another client.",
      },
    ],
  },
  {
    number: "3",
    text: "Import and Delivery",
    subitems: [
      {
        label: "a",
        text: "ALL imports are delivered to one of our partner dealerships where they are loaded onto the SAPS Registry.",
      },
      {
        label: "b",
        text: "Once the above process is completed we will be able to issue SAPS 271 forms to our clients.",
      },
    ],
  },
  {
    number: "4",
    text: "By accepting the quote and confirming your order, you are confirming that all technical specifications of your product are correct.",
  },
  {
    number: "5",
    text: "By accepting the quote and confirming your order, you confirm that you are duly qualified to own the product and have acquired all necessary competencies.",
  },
];

export const ORDER_TERMS_MARKDOWN = `## ${ORDER_TERMS_HEADING}

1. Custom Nation (Pty) Ltd represents a number of brands and has export licences approved in both USA, Canada and Europe for any product we promote.

2. By Accepting this quote you acknowledge the following:
   - **a.** That import permits are not controlled by our company.
   - **b.** That Custom Nation and all subsidiaries & partners are not responsible for any delays in the provision of import permits. This function is the sole responsibility of the South African Police Service (SAPS).
   - **c.** That the Custom Nation, its affiliates, partners & subsidiaries will not accept liability, be responsible for, or be accountable to any client who suffers a delay in the delivery of their purchased product due to the delay in provision of import permits by the SAPS.
   - **d.** That once a quote is accepted and paid that no refunds are provided until the product has arrived in South Africa and has been sold to another client.

3. Import and Delivery
   - **a.** ALL imports are delivered to one of our partner dealerships where they are loaded onto the SAPS Registry.
   - **b.** Once the above process is completed we will be able to issue SAPS 271 forms to our clients.

4. By accepting the quote and confirming your order, you are confirming that all technical specifications of your product are correct.

5. By accepting the quote and confirming your order, you confirm that you are duly qualified to own the product and have acquired all necessary competencies.
`;

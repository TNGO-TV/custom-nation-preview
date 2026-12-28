import { useRouterState } from "@tanstack/react-router";

/** The website key from Trigger: Connections, Website chat. It is public by design and only works on this site. */
const CHAT_KEY = "tb1.us-east.fd355fe26dc84c5fb17ae95c8a0e1093.rk_pub_56dafe8a21d17de1977a727ae8d4aea4db732ca0a1189451";

export function isPrivatePage(pathname: string) {
  return /^\/(?:account|operations)(?:\/|$)/i.test(pathname);
}

/** Keep the public chat script out of account and staff documents. */
export function SiteChat() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (isPrivatePage(pathname)) return null;
  return (
    <script
      src="https://app.tervory.com/trigger/widget.js"
      data-bot-key={CHAT_KEY}
      data-button="trigger"
      data-accent="#ad322c"
      data-ink="#1a201d"
      data-paper="#f9f8f5"
      data-tint="#ebe6dc"
      data-font="CN Figma Sans, sans-serif"
      data-heading-font="CN Figma Display, sans-serif"
      data-corners="square"
      data-privacy="/privacy"
      data-whatsapp="https://wa.me/27839224211"
      data-phone="+27 68 637 3249"
      defer
    />
  );
}

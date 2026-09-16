import { createServerFn } from "@tanstack/react-start";
import { staticPublishedContent } from "./static-published-content";

export const loadPublishedContent = createServerFn({ method: "GET" }).handler(
  async () => staticPublishedContent(),
);
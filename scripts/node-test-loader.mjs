export async function resolve(specifier, context, nextResolve) {
  if (specifier === "cloudflare:workers") {
    return {
      shortCircuit: true,
      url: new URL("./cloudflare-workers-stub.mjs", import.meta.url).href,
    };
  }
  // Node's type stripper does not apply bundler-style extensionless TypeScript imports.
  if (specifier.startsWith(".") && !/\.[a-z0-9]+$/i.test(specifier)) {
    try {
      return await nextResolve(`${specifier}.ts`, context);
    } catch {
      /* Fall through when the sibling is JavaScript. */
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.endsWith(".json")) {
    const result = await nextLoad(url, {
      ...context,
      importAttributes: { ...context.importAttributes, type: "json" },
    });
    return result;
  }
  return nextLoad(url, context);
}

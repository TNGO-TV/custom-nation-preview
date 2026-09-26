import { register } from "node:module";

await register("./node-test-loader.mjs", import.meta.url);

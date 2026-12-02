import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { makeConfig } from "./shared/vite-config.ts";

export default makeConfig({
  root: dirname(fileURLToPath(import.meta.url)),
  inputs: ["index.html", "impact.html"],
});

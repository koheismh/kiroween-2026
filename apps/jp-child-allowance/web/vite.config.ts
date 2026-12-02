import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { makeConfig } from "../../../site/shared/vite-config.ts";

export default makeConfig({
  root: dirname(fileURLToPath(import.meta.url)),
  dataFile: "jp-child-allowance.json",
});

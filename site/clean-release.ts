// Release pre-step: drop any previous deployable output before tsc or the build run, so a failed
// compile can never leave an old dist/ behind. Same paths as site/build.ts (relative to the repo root).
import { rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
rmSync(resolve(ROOT, "dist"), { recursive: true, force: true });
rmSync(resolve(ROOT, ".build-tmp-release"), { recursive: true, force: true });

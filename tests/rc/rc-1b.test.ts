// RC-1b: a failed tsc in the release script must not leave a previous dist/ behind (red-team R1).
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REPO, Sandbox } from "./build-sandbox.ts";

let sb: Sandbox;
beforeEach(() => {
  sb = Sandbox.create();
});
afterEach(() => sb.destroy());

describe("RC-1b: release script cleans before tsc", () => {
  it("forced tsc failure with a pre-existing dist/ and .build-tmp-release/ leaves neither", () => {
    cpSync(join(REPO, "packages", "core"), join(sb.root, "packages", "core"), {
      recursive: true,
      filter: (src) => !/(^|[\\/])(node_modules|dist|tsconfig\.tsbuildinfo)([\\/]|$)/.test(src.slice(join(REPO, "packages", "core").length)),
    });
    writeFileSync(join(sb.root, "packages", "core", "src", "forced-error.ts"), 'export const bad: number = "not a number";\n');
    mkdirSync(sb.path("dist"), { recursive: true });
    writeFileSync(sb.path("dist", "index.html"), "<html>STALE-RELEASE</html>");
    mkdirSync(sb.path(".build-tmp-release"), { recursive: true });
    writeFileSync(sb.path(".build-tmp-release", "x.txt"), "stale");

    const r = spawnSync("npm run build:release", { cwd: sb.root, shell: true, encoding: "utf8", timeout: 240_000 });
    const out = (r.stdout ?? "") + (r.stderr ?? "");
    expect(out).toContain("TS2322");
    expect(r.status).not.toBe(0);
    expect(sb.exists("dist")).toBe(false);
    expect(sb.exists(".build-tmp-release")).toBe(false);
  }, 300_000);
});

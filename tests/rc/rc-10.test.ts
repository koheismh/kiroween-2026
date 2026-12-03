// RC-10: the S5 evidence and the production US pack are unchanged since the spec started.
// Spec-start commit: cc48fe4 ("docs: finalize checkpoint-2-delivery spec"). Read-only git calls.
// Working-tree changes count too: `git diff <commit> -- <paths>` compares the commit with the working tree.
// Untracked files under these paths are checked separately because `git diff` ignores them.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO } from "./build-sandbox.ts";

const SPEC_START = "cc48fe4";
const S5_PATHS = [
  "apps/us-tax-estimator/proposals/s5-run-1",
  "apps/us-tax-estimator/proposals/s5-run-1-corrected",
  "spikes/s5",
  "docs/spikes/s5.md",
];
const PACK = "apps/us-tax-estimator/rules/pack.json";
const git = (...args: string[]): string => execFileSync("git", args, { cwd: REPO, encoding: "utf8" });

describe("RC-10: S5 evidence and production US pack", () => {
  it("the spec-start commit exists in this repository", () => {
    expect(git("cat-file", "-t", SPEC_START).trim()).toBe("commit");
  });

  it("git diff is empty for the S5 evidence paths and the production pack", () => {
    // Throws (non-zero exit) when anything differs.
    expect(() => git("diff", "--quiet", SPEC_START, "--", ...S5_PATHS, PACK)).not.toThrow();
  });

  it("no untracked files were added under the S5 evidence paths", () => {
    expect(git("ls-files", "--others", "--exclude-standard", "--", ...S5_PATHS).trim()).toBe("");
  });

  it("the S5 evidence paths exist and are tracked", () => {
    for (const p of S5_PATHS) expect(git("ls-files", "--", p).trim().length).toBeGreaterThan(0);
  });

  it("the production pack keeps 2025-revised with knownFrom 2025-07-04 and basis enactment", () => {
    const pack = JSON.parse(readFileSync(join(REPO, PACK), "utf8"));
    const v = pack.rules.flatMap((r: any) => (r.versions ?? [r])).filter((x: any) => x.versionId === "2025-revised");
    expect(v.length).toBeGreaterThan(0);
    for (const x of v) {
      expect(x.knownFrom).toBe("2025-07-04");
      expect(x.knownFromBasis).toBe("enactment");
    }
  });
});

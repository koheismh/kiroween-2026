// RC-9: Path_Guard payloads (Requirement 8.1 to 8.4). Feeds sample payloads to the hook only.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import fc from "fast-check";

const hook = resolve(__dirname, "..", ".kiro", "hooks", "guard-protected-paths.mjs");

function decision(tool_name: string, tool_input: unknown): string | undefined {
  const r = spawnSync(process.execPath, [hook], {
    input: JSON.stringify({ tool_name, tool_input }),
    encoding: "utf8",
  });
  expect(r.status).toBe(0);
  if (r.stdout === "") return undefined;
  return JSON.parse(r.stdout).hookSpecificOutput.permissionDecision;
}

const shellTools = ["execute_pwsh", "execute_bash"];
const fileTools = ["fs_write", "fs_append", "str_replace", "delete_file", "smart_relocate"];

describe("Path_Guard (RC-9)", () => {
  it("8.1: asks for protected path segments in every matcher tool", () => {
    for (const tool of [...shellTools, ...fileTools]) {
      expect(decision(tool, { path: "apps/x/ground-truth/JP-01.json" })).toBe("ask");
      expect(decision(tool, { path: "apps\\x\\approvals\\approval.json" })).toBe("ask");
    }
  });

  it("8.2: asks for command words in shell tools", () => {
    for (const tool of shellTools) {
      expect(decision(tool, { command: "node cli.js approve --app x" })).toBe("ask");
      expect(decision(tool, { command: "npm run attest" })).toBe("ask");
      expect(decision(tool, { command: "node cli.js keygen" })).toBe("ask");
      expect(decision(tool, { command: "NODE cli.js APPROVE --app x" })).toBe("ask");
    }
  });

  it("8.3: does not ask for ground-truth-candidates only", () => {
    for (const tool of [...shellTools, ...fileTools]) {
      expect(decision(tool, { path: "apps/x/ground-truth-candidates/candidates.json" })).toBeUndefined();
    }
  });

  it("8.4: command words do not trigger for file tools", () => {
    for (const tool of fileTools) {
      expect(decision(tool, { path: "docs/notes.md", text: "Run approve, then attest and keygen." })).toBeUndefined();
    }
  });

  it("does not match words that merely contain a command word", () => {
    expect(decision("execute_pwsh", { command: "git log --grep approved" })).toBeUndefined();
    expect(decision("execute_pwsh", { command: "ls apps/x/rules" })).toBeUndefined();
  });

  it("8.4 field independence", () => {
    const field = fc.constantFrom("command", "cwd", "description", "extra", "text");
    const filler = fc.stringMatching(/^[a-z ]{0,12}$/);
    fc.assert(
      fc.property(
        field,
        filler,
        filler,
        fc.constantFrom("attest", "approve", "keygen"),
        fc.constantFrom(...shellTools),
        (f, a, b, word, tool) => decision(tool, { [f]: `${a} ${word} ${b}` }) === "ask",
      ),
      { numRuns: 25 },
    );
    fc.assert(
      fc.property(
        field,
        filler,
        filler,
        fc.constantFrom("ground-truth", "approvals"),
        fc.constantFrom(...shellTools, ...fileTools),
        (f, a, b, seg, tool) => decision(tool, { [f]: `${a} x/${seg}/y.json ${b}` }) === "ask",
      ),
      { numRuns: 25 },
    );
  }, 60_000);
});

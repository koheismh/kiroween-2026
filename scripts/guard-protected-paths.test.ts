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

  // Fail-closed property. Shell tools: the inert free-text fields (description, explanation) are
  // excluded because they are never executed; every other field is treated as command text.
  // File tools: content fields (text, oldStr, newStr, content) are excluded; path fields ask.
  it("8.4 field independence (fail closed)", () => {
    const shellField = fc.constantFrom("command", "cwd", "extra", "text");
    const fileField = fc.constantFrom("path", "targetFile", "sourcePath", "destinationPath", "extra");
    const filler = fc.stringMatching(/^[a-z ]{0,12}$/);
    fc.assert(
      fc.property(
        shellField,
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
        shellField,
        filler,
        filler,
        fc.constantFrom("ground-truth", "approvals"),
        fc.constantFrom(...shellTools),
        (f, a, b, seg, tool) => decision(tool, { [f]: `${a} x/${seg}/y.json ${b}` }) === "ask",
      ),
      { numRuns: 25 },
    );
    fc.assert(
      fc.property(
        fileField,
        fc.constantFrom("ground-truth", "approvals", "GROUND-TRUTH", "Approvals"),
        fc.constantFrom("/", "\\"),
        fc.constantFrom(...fileTools),
        (f, seg, sep, tool) => decision(tool, { [f]: `apps${sep}x${sep}${seg}${sep}y.json` }) === "ask",
      ),
      { numRuns: 25 },
    );
    // Unknown commands that mention a protected path or a word stay ask (ambiguous, fail closed).
    fc.assert(
      fc.property(
        fc.constantFrom("frobnicate", "mytool --x", "python tool.py", "node script.mjs"),
        fc.constantFrom("apps/x/ground-truth/a.json", "apps\\x\\approvals\\b.json", "approve", "KEYGEN"),
        fc.constantFrom(...shellTools),
        (cmd, arg, tool) => decision(tool, { command: `${cmd} ${arg}` }) === "ask",
      ),
      { numRuns: 25 },
    );
  }, 60_000);

  it("description and explanation are inert for shell tools", () => {
    expect(decision("execute_pwsh", { command: "git status", description: "Check state before approve" })).toBeUndefined();
  });
});

const cli = "packages/core/src/node/cli.ts";
const gt = "apps/jp-child-allowance/ground-truth/JP-01.json";
const ap = "apps/us-tax-estimator/approvals/approval.json";

// Each command must not ask: clearly safe operations.
const SAFE_SHELL: string[] = [
  "git diff --name-only HEAD~1 -- apps | Select-String ground-truth",
  "git diff --name-only | Select-String ground-truth",
  `git diff -- ${gt}`,
  `git log --oneline -- apps\\jp-child-allowance\\approvals`,
  `git show HEAD:${gt}`,
  "git status --short; git log -3",
  "git --no-pager log --grep approve",
  "git grep -n attest -- docs",
  "git ls-files apps/*/ground-truth",
  "git rev-parse HEAD; git blame docs/decisions.md",
  "git branch --list",
  "git branch -a",
  `Get-Content ${ap}`,
  `Get-Content apps\\jp-child-allowance\\trust-anchor.json | Select-Object -First 5`,
  "Get-ChildItem apps -Recurse | Where-Object Name -like '*approve*' | Sort-Object Name",
  "Get-ChildItem -Recurse apps/*/ground-truth | Measure-Object",
  "Select-String -Path docs/*.md -Pattern 'approve|attest|keygen'",
  "Test-Path apps/x/approvals/approval.json",
  `Get-Content ${cli} | Format-Table`,
  `cat ${gt}`,
  "type apps\\x\\ground-truth\\JP-01.json",
  "dir apps/x/approvals",
  "ls apps/x/ground-truth",
  `head -n 5 ${gt}; tail -n 5 ${gt}; wc -l ${gt}`,
  "rg approve docs",
  "rg -n keygen .kiro/specs",
  "grep -rn attest docs README.md",
  "findstr /s attest docs\\*.md",
  "GIT DIFF --NAME-ONLY | SELECT-STRING GROUND-TRUTH",
  "git diff --name-only 2>&1 | Select-String ground-truth",
  "npm test",
  "npm run test",
  "npm run test:rc",
  "npm run typecheck",
  "npm run build:dev",
  "npm run build:release",
  "npx vitest run tests/rc/rc-3.test.ts",
  "npx vitest run tests/rc/rc-3.test.ts tests/rc/rc-4.test.ts 2>&1",
  'npx vitest run packages/core/src/node/cli.test.ts -t "approve flow"',
  "npx vitest run packages/core/src/node/approval.test.ts",
  "npx vitest run scripts/guard-protected-paths.test.ts",
  "npm run test -- approve",
  "npx tsc -b packages/core",
  "npx tsc --noEmit -p tsconfig.web.json",
  "npm run typecheck && npm test",
  "git status; npx vitest run tests/rc/rc-3.test.ts",
  "ls apps/x/ground-truth-candidates",
  "Get-Content docs/decisions.md",
];

// Each command must ask: human-only CLI, protected writes, or ambiguous mentions.
const PROTECTED_SHELL: string[] = [
  "npm run approve -- --app apps/us-tax-estimator",
  "npm run attest -- --app apps/jp-child-allowance",
  "npm run keygen",
  "npx changeling approve --app apps/x",
  `npx tsx ${cli} attest --app apps/jp-child-allowance`,
  `npx tsx ${cli} approve --app apps/us-tax-estimator --at 2026-12-03`,
  `node --import tsx ${cli} keygen --app apps/x`,
  "node packages/core/dist/node/bin.js approve --app apps/x",
  "node packages\\core\\dist\\node\\bin.js ATTEST --app apps\\x",
  "changeling approve --app apps/x",
  "$env:CHANGELING_PASSPHRASE='x'; npm run build:dev",
  "$env:CHANGELING_PASSPHRASE='x'; npm run approve",
  "CHANGELING_PASSPHRASE=x npm test",
  "echo $env:CHANGELING_PASSPHRASE",
  "git status; npm run approve",
  "git status && npm run attest",
  "git status | npm run keygen",
  "npm test; npm run approve",
  "npx vitest run tests/rc/rc-3.test.ts && npm run approve",
  'powershell -c "npm run attest"',
  'powershell -Command "git status; npm run approve"',
  'pwsh -c "git diff | Select-String approve"',
  "cmd /c npm run approve",
  'cmd /c "npm run keygen"',
  'bash -c "npm run attest"',
  "echo $(npm run approve)",
  "(npm run approve)",
  "FOO=1 npm run approve",
  `echo x > ${gt}`,
  `echo x >> ${ap}`,
  `echo x > apps\\x\\approvals\\approval.json`,
  `Get-Content ${gt} > ${ap}`,
  `Set-Content ${gt} 'x'`,
  `Add-Content -Path ${gt} -Value x`,
  `Out-File -FilePath ${ap}`,
  `New-Item ${ap}`,
  `Remove-Item ${gt}`,
  `Remove-Item -Recurse apps\\x\\approvals`,
  `Move-Item ${gt} tmp`,
  `Copy-Item tmp ${gt}`,
  `Rename-Item ${gt} y.json`,
  `rm ${gt}`,
  `mv ${ap} tmp`,
  `cp tmp ${ap}`,
  `del apps\\x\\ground-truth\\JP-01.json`,
  `sed -i s/a/b/ ${gt}`,
  `git checkout -- ${gt}`,
  `git restore ${gt}`,
  `git rm ${gt}`,
  `git mv ${gt} y`,
  `git apply ${gt}`,
  "git reset apps/x/approvals",
  "git clean -fd apps/x/ground-truth",
  `git stash push -- ${gt}`,
  "git diff --output=apps/x/approvals/d.txt",
  `git diff > ${ap}`,
  `node -e "require('fs').writeFileSync('${gt}','x')"`,
  `python -c "open('${gt}','w').write('x')"`,
  "git status; Remove-Item apps/x/approvals/approval.json",
  "Get-Content ~/.changeling/approver.key",
  "cat approver.key",
  "frobnicate apps/x/ground-truth/a.json",
  "some-unknown-tool apps\\x\\APPROVALS\\a.json",
  "echo hello approve",
  "Invoke-Expression 'git status' ; echo apps/x/ground-truth",
  "git status; echo `git log` apps/x/approvals",
  'echo "unterminated apps/x/approvals',
  `npx vitest run ${gt}`,
  `npx tsc --outFile ${ap}`,
  "npx vitest run x --outputFile=apps/x/approvals/r.json",
  "npx vitest run packages/core/src/node/cli.ts",
];

const SAFE_FILE: Array<[string, Record<string, unknown>]> = [
  ["fs_write", { path: "docs/decisions.md", text: "Run approve, then attest and keygen. See apps/x/ground-truth/JP-01.json and approvals/." }],
  ["fs_append", { path: "docs/spikes/s3.md", text: "CHANGELING_PASSPHRASE and apps/x/approvals/ are protected." }],
  ["str_replace", { path: "README.md", oldStr: "approve", newStr: "approve (human only) approvals/", replace_all: false }],
  ["fs_write", { path: "tests/rc/rc-3.test.ts", text: "approve attest keygen ground-truth approvals" }],
  ["fs_write", { path: ".kiro/specs/x/tasks.md", text: "Never run approve; edit approvals/ by hand." }],
  ["fs_write", { path: "apps/x/ground-truth-candidates/candidates.json", text: "{}" }],
  ["fs_write", { path: "apps/x/proposals/p.md", explanation: "mentions apps/x/ground-truth" }],
];

const PROTECTED_FILE: Array<[string, Record<string, unknown>]> = [
  ["fs_write", { path: gt, text: "{}" }],
  ["fs_write", { path: "apps\\x\\ground-truth\\JP-99.json", text: "{}" }],
  ["fs_write", { path: "C:\\repo\\APPS\\X\\Approvals\\approval.json", text: "{}" }],
  ["fs_append", { path: ap, text: "x" }],
  ["str_replace", { path: "apps/x/ground-truth/ground-truth.lock", oldStr: "a", newStr: "b" }],
  ["delete_file", { targetFile: gt, explanation: "x" }],
  ["fs_write", { path: "apps/x/trust-anchor.json", text: "{}" }],
  ["fs_write", { path: "apps/x/approvals/approver.pub", text: "x" }],
  ["fs_write", { path: "approver.key", text: "x" }],
  ["fs_write", { path: "C:\\Users\\me\\.changeling\\approver.key", text: "x" }],
  ["smart_relocate", { sourcePath: "docs/a.md", destinationPath: "apps/x/approvals/a.md" }],
  ["smart_relocate", { sourcePath: gt, destinationPath: "docs/a.json" }],
];

describe("Path_Guard classifier regression tables", () => {
  it("SAFE shell commands do not ask (both shell tools)", () => {
    for (const tool of shellTools) {
      for (const command of SAFE_SHELL) {
        expect({ tool, command, d: decision(tool, { command }) }).toEqual({ tool, command, d: undefined });
      }
    }
  }, 120_000);

  it("PROTECTED shell commands ask (both shell tools)", () => {
    for (const tool of shellTools) {
      for (const command of PROTECTED_SHELL) {
        expect({ tool, command, d: decision(tool, { command }) }).toEqual({ tool, command, d: "ask" });
      }
    }
  }, 120_000);

  it("a safe command with a protected cwd still asks", () => {
    expect(decision("execute_pwsh", { command: "git status", cwd: "C:\\repo\\apps\\x\\ground-truth" })).toBe("ask");
  });

  it("SAFE file-tool writes do not ask", () => {
    for (const [tool, input] of SAFE_FILE) {
      expect({ tool, input, d: decision(tool, input) }).toEqual({ tool, input, d: undefined });
    }
  });

  it("PROTECTED file-tool writes ask", () => {
    for (const [tool, input] of PROTECTED_FILE) {
      expect({ tool, input, d: decision(tool, input) }).toEqual({ tool, input, d: "ask" });
    }
  });

  it("unparseable payloads are classified as shell text", () => {
    const r = spawnSync(process.execPath, [hook], { input: "npm run approve", encoding: "utf8" });
    expect(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision).toBe("ask");
  });
});

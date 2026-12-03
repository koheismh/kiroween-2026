// PreToolUse guard: ask before an agent touches ground-truth/ or approvals/ or runs the
// human-only CLI (attest, approve, keygen). Guard rail only. The signature and the load-time
// digest check are the enforcement; nothing here is relied on for integrity.
//
// Classifier (fail closed):
//  File tools: ask only when a path-bearing field names a protected path. Content fields
//    (text, oldStr, newStr, content) are never inspected.
//  Shell tools: ask when the command references the passphrase variable or the private key.
//    Otherwise, a command that mentions neither a protected path, a human-only word, nor the
//    CLI entry is not asked about. A command that does mention one is allowed only if every
//    segment (split on ; & | and newlines, quote-aware) is an allowlisted read-only command
//    or an allowlisted test/build command, with no redirection, subshell, script block or
//    wrapper. Anything else asks.
//  Not covered (a rail, not a sandbox): obfuscated paths built at run time, for example
//    node -e code that assembles a protected path from pieces.
let raw = "";
process.stdin.setEncoding("utf8");
for await (const chunk of process.stdin) raw += chunk;

let payload = {};
try {
  payload = JSON.parse(raw);
} catch {
  // Unparseable input: classify the raw text as a shell command.
  payload = { tool_input: raw };
}

const input = payload.tool_input ?? payload.toolInput ?? payload.input ?? payload;
const toolName = String(payload.tool_name ?? payload.toolName ?? payload.tool ?? "");
const FILE_TOOLS = /^(fs_write|fs_append|str_replace|delete_file|smart_relocate)$/;
// A missing or unknown tool name is treated as a shell call so the check is not skipped.
const isFileTool = FILE_TOOLS.test(toolName);

// ---- normalization and patterns (all applied to lower-cased text with / separators) ----
const norm = (s) => s.toLowerCase().replace(/\\/g, "/");
const LB = "(?<=^|[/\"'\\s=:(,;|&<>`])";
const LA = "(?=[/\"'\\s)*?\\[;|&<>,`]|$)";
// ground-truth/ and approvals/ segments (not ground-truth-candidates), trust anchor, approver public key.
const PROT = new RegExp(`${LB}(?:ground-truth|approvals)${LA}|trust-anchor\\.json|approver\\.pub|${LB}(?:ground|approv)[a-z0-9_]{0,6}~\\d`);
// Private key material: reading it is as sensitive as writing it.
const PRIV = new RegExp(`approver\\.key|${LB}\\.changeling${LA}`);
const PASS = /changeling_passphrase/;
const WORD = /(?<![a-z0-9])(attest|approve|keygen)(?![a-z0-9])/;
// CLI entry points and the package bin name. "cli.test.ts" does not match.
const CLI = /node\/(?:cli|bin)\.(?:ts|js|mjs|cjs)(?![a-z0-9])|(?<=^|[/"'\s=])changeling(?=[\s"']|$)/;

// ---- shell command parsing ----
function parse(s) {
  const segs = [];
  let toks = [];
  let cur = "";
  let has = false;
  let q = null;
  const flags = { redirect: false, subshell: false, brace: false, unterminated: false };
  const endTok = () => {
    if (has) toks.push(cur);
    cur = "";
    has = false;
  };
  const endSeg = () => {
    endTok();
    if (toks.length) segs.push(toks);
    toks = [];
  };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) {
        q = null;
        continue;
      }
      if (q === '"' && (c === "`" || (c === "$" && s[i + 1] === "("))) flags.subshell = true;
      cur += c;
      continue;
    }
    if (c === "'" || c === '"') {
      q = c;
      has = true;
      continue;
    }
    if (c === "`" || c === "(" || c === ")") flags.subshell = true;
    else if (c === "{" || c === "}") flags.brace = true;
    else if (c === ">" || c === "<") flags.redirect = true;
    else if (c === ";" || c === "&" || c === "|" || c === "\n" || c === "\r") {
      endSeg();
      continue;
    } else if (/\s/.test(c)) {
      endTok();
      continue;
    }
    cur += c;
    has = true;
  }
  if (q) flags.unterminated = true;
  endSeg();
  return { segs, flags };
}

// Redirections that write nothing (2>&1, >$null, >/dev/null, >nul) are not redirections.
const stripBenign = (s) => s.replace(/\d?>&\d/g, " ").replace(/\d?>>?\s*(?:\$null|\/dev\/null|nul)(?![a-z0-9._])/g, " ");

// ---- allowlists ----
const GIT_SUBS = new Set(["status", "log", "show", "diff", "grep", "ls-files", "rev-parse", "blame", "branch"]);
const GIT_BAD_ARG = /^(?:--output|-o|--ext-diff|--open-files-in-pager|--textconv)/;
const BRANCH_FLAGS = new Set(["-a", "-r", "-v", "-vv", "--list", "-l", "--all", "--remotes", "--show-current", "--no-color", "--merged", "--no-merged", "--contains"]);
const READ_CMDS = new Set([
  "get-content", "get-childitem", "select-string", "test-path", "measure-object", "select-object",
  "where-object", "sort-object", "gc", "gci", "sls",
  "ls", "cat", "type", "dir", "head", "tail", "wc", "rg", "grep", "findstr",
]);
const FORMAT_CMDS = new Set(["format-table", "format-list", "format-wide", "format-custom", "format-hex"]);
const TEST_SCRIPTS = new Set(["test", "test:rc", "typecheck", "build:dev", "build:release"]);

function isReadOnly(t) {
  const cmd = t[0].replace(/\.exe$/, "");
  const args = t.slice(1);
  if (cmd === "git") {
    let i = 0;
    while (args[i] === "--no-pager") i++;
    const sub = args[i];
    if (!GIT_SUBS.has(sub)) return false;
    const rest = args.slice(i + 1);
    if (rest.some((a) => GIT_BAD_ARG.test(a))) return false;
    if (sub === "branch") {
      const listing = rest.some((a) => ["--list", "-l", "--contains", "--merged", "--no-merged"].includes(a));
      return rest.every((a) => BRANCH_FLAGS.has(a) || (listing && !a.startsWith("-")));
    }
    return true;
  }
  if (cmd === "rg" && args.some((a) => a.startsWith("--pre"))) return false;
  return READ_CMDS.has(cmd) || FORMAT_CMDS.has(cmd);
}

function isTestCmd(t) {
  let i = 0;
  while (i < t.length && /^[a-z_][a-z0-9_]*=/.test(t[i])) i++; // leading VAR=value
  const cmd = (t[i] ?? "").replace(/\.cmd$/, "");
  let rest;
  if (cmd === "npm") {
    if (t[i + 1] === "test") rest = t.slice(i + 2);
    else if (t[i + 1] === "run" && TEST_SCRIPTS.has(t[i + 2])) rest = t.slice(i + 3);
    else return false;
  } else if (cmd === "npx") {
    let j = i + 1;
    while (t[j] === "--no-install" || t[j] === "--no") j++;
    if (t[j] === "vitest" && t[j + 1] === "run") rest = t.slice(j + 2);
    else if (t[j] === "tsc") rest = t.slice(j + 1);
    else return false;
  } else return false;
  // Arguments may contain human-only words as text (test names, file names), but not
  // protected paths, the private key, or a CLI entry point.
  const joined = rest.join(" ");
  return !PROT.test(joined) && !PRIV.test(joined) && !CLI.test(joined);
}

// ---- classifiers: return a reason string to ask, or null ----
function classifyShell(rawCmd) {
  const s = norm(rawCmd);
  if (PASS.test(s) || PRIV.test(s)) {
    return "This references the approver passphrase variable or the approver private key. Only the human developer uses these. Confirm only if you made this request.";
  }
  const prot = PROT.test(s);
  const word = WORD.test(s);
  const cli = CLI.test(s);
  if (!prot && !word && !cli) return null;
  const { segs, flags } = parse(stripBenign(s));
  const clean = segs.length > 0 && !flags.redirect && !flags.subshell && !flags.brace && !flags.unterminated;
  if (clean && segs.every((t) => isReadOnly(t) || isTestCmd(t))) return null;
  return word || cli
    ? "This shell command mentions attest, approve, keygen or the CLI entry and is not a plain read-only or test command. Only the human developer runs these. Confirm only if you made this request."
    : "This shell command mentions ground-truth/, approvals/, the trust anchor or the approver public key and is not a plain read-only or test command. Confirm only if you made this request.";
}

const CONTENT_KEYS = new Set(["text", "oldstr", "newstr", "content", "description", "explanation"]);
const INERT_SHELL_KEYS = new Set(["description", "explanation"]);

function entries(value, key = "") {
  if (typeof value === "string") return [[key, value]];
  if (Array.isArray(value)) return value.flatMap((v) => entries(v, key));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => entries(v, key || k));
  return [];
}

function decide() {
  for (const [key, value] of entries(input)) {
    const k = key.toLowerCase();
    if (isFileTool) {
      if (CONTENT_KEYS.has(k)) continue;
      const v = norm(value);
      if (PROT.test(v) || PRIV.test(v)) {
        return "This touches ground-truth/, approvals/, the trust anchor or approver key files. Only the human developer may change these (attest/approve). Confirm only if you made this request.";
      }
    } else {
      if (INERT_SHELL_KEYS.has(k)) continue;
      const reason = classifyShell(value);
      if (reason) return reason;
    }
  }
  return null;
}

const reason = decide();
if (reason) {
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { permissionDecision: "ask", permissionDecisionReason: reason } }),
  );
}
process.exit(0);

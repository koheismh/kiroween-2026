// PreToolUse guard: ask before an agent touches ground-truth/ or approvals/.
// Guard rail only. The digest lock and signature check are the enforcement.
// Reads the hook JSON from stdin; inspects only the tool input (file paths and shell text).
let raw = "";
process.stdin.setEncoding("utf8");
for await (const chunk of process.stdin) raw += chunk;

let payload = {};
try {
  payload = JSON.parse(raw);
} catch {
  // Unparseable input: fall back to scanning the raw text.
  payload = { tool_input: raw };
}

const input = payload.tool_input ?? payload.toolInput ?? payload.input ?? payload;
const text = typeof input === "string" ? input : JSON.stringify(input);

// Matches path segments "ground-truth" or "approvals" (not "ground-truth-candidates").
// JSON.stringify doubles backslashes, so accept one or more of / or \ as separator.
const protectedSegment = /(^|[\\/"'\s])(ground-truth|approvals)(?=[\\/"'\s]|$)/i;

// Human-only CLI command words, checked for shell tools only (file tools may mention them).
// Matches the word itself, not "approved" or "approvals".
const commandWord = /(?<![A-Za-z0-9])(attest|approve|keygen)(?![A-Za-z0-9])/i;
const toolName = String(payload.tool_name ?? payload.toolName ?? payload.tool ?? "");
const fileTools = /^(fs_write|fs_append|str_replace|delete_file|smart_relocate)$/;
// A shell tool is any tool in the matcher that is not a known file tool. A missing
// tool name is treated as a shell call so the check is not skipped by omission.
const isShell = !fileTools.test(toolName);

const askForPath = protectedSegment.test(text);
const askForCommand = isShell && commandWord.test(text);

if (askForPath || askForCommand) {
  const reason = askForPath
    ? "This touches ground-truth/ or approvals/. Only the human developer may change these (attest/approve). Confirm only if you made this request."
    : "This shell command contains attest, approve, or keygen. Only the human developer runs these. Confirm only if you made this request.";
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        permissionDecision: "ask",
        permissionDecisionReason: reason,
      },
    }),
  );
}
process.exit(0);

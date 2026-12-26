// codex-answer-form (T-170): the runner asks Codex for a review's form with --output-schema, in the strict form OpenAI
// takes, and reads null in an optional field of that answer as unknown. No real codex, claude or network: a fake codex
// sits first on PATH, and the Claude that takes its seat is a function.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { gateReasons } from "../lib/auto/gate.mjs";
import { REVIEW_SCHEMA, reviewCommit } from "../lib/auto/review.mjs";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|CLAUDE|CODEX|XDG_CONFIG_HOME|CROSS_REVIEW)/.test(k)) delete process.env[k];
process.env.HOME = tempDir("caf-home-");
process.env.PMX_AUTO_HOME = tempDir("caf-auto-");

const LIMIT = { timeout: 60_000 };
const HEAD = "a".repeat(40);
const LOSS = { severity: "critical", title: "data loss", detail: "all rows" };
const NULLS = { perspective: null, file: null, line: null };
const WORDS = "fix this:\nerror: line of the prompt";
const exe = (file, text) => {
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};

// A PATH folder whose codex keeps its arguments, its prompt and the form it was given, then runs `exec` (sh; $out is the
// answer file, $form the form's file or empty).
function fakeCodex(exec) {
  const bin = tempDir("caf-bin-");
  exe(path.join(bin, "gitleaks"), "#!/bin/sh\ncat > /dev/null\n");
  exe(path.join(bin, "codex"), `#!/bin/sh
if [ "$1" = login ]; then echo 'Logged in using ChatGPT' >&2; exit; fi
n=$(ls "${bin}" | grep -c '^args-')
printf '%s\\n' "$@" > "${bin}/args-$n"
out=""; form=""
while [ $# -gt 0 ]; do [ "$1" = "-o" ] && out="$2"; [ "$1" = "--output-schema" ] && form="$2"; shift; done
cat > "${bin}/prompt"
[ -n "$form" ] && cp "$form" "${bin}/form"
${exec}
`);
  return {
    path: `${bin}:${path.dirname(process.execPath)}:/usr/bin:/bin`,
    calls: () => readdirSync(bin).filter((f) => f.startsWith("args-")).length,
    args: () => readFileSync(path.join(bin, "args-0"), "utf8").trim().split("\n"),
    prompt: () => readFileSync(path.join(bin, "prompt"), "utf8"),
    form: () => (existsSync(path.join(bin, "form")) ? JSON.parse(readFileSync(path.join(bin, "form"), "utf8")) : null),
  };
}
const answers = (value) => fakeCodex(`cat > "$out" <<'JSON'\n${JSON.stringify(value)}\nJSON`);

// One review by an outside model in a seat that also looks at security. claude: how often a Claude had to take the seat.
async function review(fake, reviewer = { name: "Codex subscription", provider: "codex", subscription: true }, words = WORDS) {
  const runDir = tempDir("caf-run-");
  writeFileSync(path.join(runDir, "workflow.config.json"), JSON.stringify({ crossReview: { enabled: true, reviewers: [{ ...reviewer, subscription: undefined }] } }));
  writeFileSync(path.join(runDir, ".env"), "CAF_API_KEY=k-0123\n");
  let claude = 0;
  const seat = { id: "goal-2", lead: "goal", perspective: "goal", perspectives: ["goal", "security"], persona: "p", kind: "external", reviewer };
  const ctx = {
    runDir, root: runDir, sha: HEAD, round: 1, settings: "", words, acceptance: null, diff: "", missing: [], outside: { diff: "", missing: [] }, withheld: [], open: [], decisions: "",
    worktreeAt: async () => runDir,
    run: async () => ((claude += 1), { ok: true, structured: { findings: [], resolved: [] }, result: { subtype: "success", is_error: false } }),
  };
  const PATH = process.env.PATH;
  process.env.PATH = fake.path;
  try {
    const [res] = await reviewCommit(ctx, [seat]);
    return { res, claude, gate: gateReasons({ head: HEAD, need: 1, reviews: [res] }).filter((x) => /critical/.test(x)) };
  } finally {
    process.env.PATH = PATH;
  }
}

// OpenAI's strict mode refuses a form that breaks one of these, and then every review of Codex fails.
function checkStrict(strict, plain, at = "form") {
  const types = [].concat(strict.type);
  assert.ok(types.every((t) => typeof t === "string"), `${at}: has a type`);
  assert.deepEqual(types.filter((t) => t !== "null"), [plain.type], `${at}: the type that judgeAnswer asks for`);
  assert.deepEqual(strict.enum, plain.enum, at);
  if (types.includes("object")) {
    const keys = Object.keys(plain.properties);
    assert.equal(strict.additionalProperties, false, at);
    assert.deepEqual(Object.keys(strict.properties), keys, at);
    assert.deepEqual([...strict.required].sort(), [...keys].sort(), at);
    for (const k of keys) {
      assert.equal([].concat(strict.properties[k].type).includes("null"), !plain.required.includes(k), `${at}/${k}: null only for what may be left out`);
      checkStrict(strict.properties[k], plain.properties[k], `${at}/${k}`);
    }
  }
  if (types.includes("array")) checkStrict(strict.items, plain.items, `${at}/items`);
}

test("form-sent: the runner gives Codex the strict form in its own folder and asks for null where something is unknown", LIMIT, async () => {
  const fake = answers({ findings: [], resolved: [], summary: "fine" });
  const { res } = await review(fake);
  assert.equal(res.kind, "external");
  const args = fake.args();
  assert.ok(args.includes("--output-schema"), args.join(" "));
  assert.equal(path.dirname(args[args.indexOf("--output-schema") + 1]), args[args.indexOf("-C") + 1], "the only folder it may read");
  checkStrict(fake.form(), REVIEW_SCHEMA);
  assert.match(fake.prompt(), /null for an optional one \(`perspective`, `file`, `line`, `summary`\) you do not know/);
  assert.doesNotMatch(fake.prompt(), /leave out|never null/);
  assert.ok(fake.prompt().includes(JSON.stringify(fake.form())), "the prompt shows the same form");
});

test("form-sent: scripts/review asks for text and gives no form", LIMIT, () => {
  const fake = fakeCodex(`echo 'codex says: fine' > "$out"`);
  const dir = path.join(tempDir("caf-repo-"), "project");
  mkdirSync(path.join(dir, "product/features/demo"), { recursive: true });
  spawnSync("git", ["init", "-q", "-b", "main", dir]);
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ crossReview: { enabled: true, reviewers: [{ name: "codex", provider: "codex" }] } }));
  writeFileSync(path.join(dir, "product/features/demo/intent.md"), "# demo\n");
  writeFileSync(path.join(dir, "product/features/demo/acceptance.json"), '{"items":[]}\n');
  const r = spawnSync(path.join(import.meta.dirname, "..", "review"), ["plan", "demo", "--reviewers", "2"], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: fake.path } });
  assert.match(r.stdout, /codex says: fine/, r.stderr);
  assert.ok(!fake.args().includes("--output-schema"));
});

test("null-is-unknown: null in the optional fields of Codex's answer does not cost it the seat", LIMIT, async () => {
  const { res, claude } = await review(answers({ findings: [{ severity: "major", title: "slow", detail: "d", ...NULLS }], resolved: [], summary: null }));
  assert.deepEqual([res.ok, res.kind, res.replaced, res.lostCodex, claude], [true, "external", undefined, undefined, 0], res.why);
  assert.deepEqual(res.findings, [{ severity: "major", title: "slow", detail: "d", perspective: "security", id: "goal-2-r1-1" }], "unlabeled in a seat that looks at security: kept out of public text");
  assert.equal(res.summary, "");
});

test("wrong-form-refused: null in a required field costs Codex the seat, and its critical finding still blocks", LIMIT, async () => {
  const found = { ...LOSS, ...NULLS };
  const wrong = {
    "a title is null": [{ findings: [found, { severity: "minor", title: null, detail: "d", ...NULLS }], resolved: [], summary: null }, "findings/1/title must be string"],
    "a severity that was not offered": [{ findings: [{ ...found, severity: "Critical" }], resolved: [], summary: null }, "findings/0/severity must be equal to one of the allowed values"],
    "a finding is null": [{ findings: [found, null], resolved: [], summary: null }, "findings/1 must be object"],
    "resolved is null": [{ findings: [found], resolved: null, summary: null }, "resolved must be array"],
    "findings is one finding": [{ findings: found, resolved: [], summary: null }, "findings must be array"],
  };
  for (const [name, [answer, why]] of Object.entries(wrong)) {
    const { res, claude, gate } = await review(answers(answer));
    assert.deepEqual([res.ok, res.kind, res.lostCodex, claude], [true, "claude", "failed", 1], name);
    assert.ok(res.why.endsWith(`asked for: ${why}`), `${name}: names only what is wrong: ${res.why}`);
    assert.deepEqual(gate, ["1 open critical finding(s): goal-2-r1-1"], name);
  }
  const { res, claude } = await review(answers({ findings: null, resolved: [], summary: null }));
  assert.deepEqual([res.kind, claude], ["claude", 1]);
  assert.match(res.why, /findings must be array$/);
});

test("wrong-form-refused: another outside model is asked as before, and its null is a wrong form", LIMIT, async () => {
  let asked = "";
  const server = http.createServer((req, res) => {
    req.on("data", (d) => { asked += d; });
    req.on("end", () => res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ findings: [{ severity: "minor", title: "x", detail: "d", line: null }], resolved: [] }) } }] })));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  try {
    const { res, claude } = await review(fakeCodex("exit 1"), { name: "m", provider: "openai-compatible", model: "m", baseUrl: `http://127.0.0.1:${server.address().port}`, keyEnv: "CAF_API_KEY" });
    assert.deepEqual([res.kind, claude], ["claude", 1]);
    assert.match(res.why, /findings\/0\/line must be integer$/);
    assert.match(asked, /leave out an optional field[^.]*never null/);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

// What codex writes to stderr: the prompt again, then the reason, whose last line says nothing. Without the option it answers.
const ECHO = `cat "$(dirname "$0")/prompt" >&2`;
const NO_FORM = `[ -z "$form" ] && { echo '{"findings":[],"resolved":[]}' > "$out"; exit; }`;
const REFUSED = {
  "it does not know the option": [`cat >&2 <<'TEXT'
error: unexpected argument '--output-schema' found

  tip: to pass '--output-schema' as a value, use '-- --output-schema'

Usage: codex exec [OPTIONS] [PROMPT]

For more information, try '--help'.
TEXT
exit 2`, "codex exit 2: error: unexpected argument '--output-schema' found"],
  "OpenAI refuses the form": [`cat >&2 <<'TEXT'
ERROR: {
  "type": "error",
  "status": 400,
  "error": {
    "type": "invalid_request_error",
    "code": "invalid_json_schema",
    "message": "Invalid schema for response_format 'codex_output_schema': 'line' is missing.",
    "param": "text.format.schema"
  }
}
TEXT
exit 1`, "codex exit 1: Invalid schema for response_format 'codex_output_schema': 'line' is missing."],
  "it reports an error, then the one it ended with": [`echo 'ERROR: stream error, trying again' >&2; echo '{"message": "not of an error"}' >&2
echo 'ERROR: {"message": "the \\"form\\" was refused"}' >&2
exit 1`, 'codex exit 1: the \\"form\\" was refused'],
};

test("old-codex: one that does not take the form is called once, Claude takes the seat, and the record says why", LIMIT, async () => {
  for (const [name, [exec, why]] of Object.entries(REFUSED)) {
    const fake = fakeCodex(`${NO_FORM}\n${ECHO}\n${exec}`);
    const { res, claude } = await review(fake);
    assert.deepEqual([fake.calls(), res.ok, res.kind, res.lostCodex, claude], [1, true, "claude", "failed", 1], name);
    assert.equal(res.why, why, name);
  }
});

test("old-codex: a long reason keeps its end, where the refused field is named", LIMIT, async () => {
  const said = "Invalid schema for response_format 'codex_output_schema': In context=('properties', 'findings', 'items'), 'required' is required to be supplied and to be an array including every key in properties. Missing 'line'.";
  const { res } = await review(fakeCodex(`echo "ERROR: {\\"message\\": \\"${said}\\"}" >&2; exit 1`));
  assert.ok(res.why.length <= 200, `${res.why.length}`);
  assert.match(res.why, /^codex exit 1: Invalid schema for response_format .* … .*Missing 'line'\.$/);
});

test("old-codex: a long prompt in Korean, which reaches the runner in pieces, is not taken for the reason either", LIMIT, async () => {
  const words = Array.from({ length: 4000 }, (_, i) => `${i % 2 ? "error: " : ""}환불 함수가 음수 금액을 받으면 두 번 돌려준다 ${i}`).join("\n"); // over 200 KB; a pipe gives 64 KB at most
  for (const [end, why] of [["exit 1", "codex exit 1: "], ["kill -9 $$", "codex was killed"]]) {
    const { res } = await review(fakeCodex(`${ECHO}\necho >&2\n${end}`), undefined, words);
    assert.equal(res.why, why);
  }
});

test("old-codex: the reason never holds a line of the prompt", LIMIT, async () => {
  const indented = `sed 's/^/  /' "$(dirname "$0")/prompt" >&2; echo >&2`;
  for (const echo of [ECHO, `${ECHO}; echo >&2`, indented]) {
    for (const [exec, why] of [["echo 'usage limit' >&2; exit 9", "codex exit 9: usage limit"], ["exit 9", "codex exit 9: "]]) {
      const { res } = await review(fakeCodex(`${echo}\n${exec}`));
      assert.equal(res.why, why, echo);
    }
  }
});

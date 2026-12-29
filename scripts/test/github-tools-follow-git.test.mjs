// github-tools-follow-git (T-233): what the guard lets the AI do on GitHub follows the git settings, whichever tool it uses
// (the GitHub MCP tools, gh, gh api); scripts/pmx-auto check reads the account in use; pmx-init uploads nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { checkBash, decide, isPlainText, parse } from "../lib/guard.mjs";
import { fakeGithub, fakePrograms } from "./fake-github.mjs";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|GIT_|GH_|GITHUB_|CLAUDECODE$|CLAUDE_PROJECT_DIR$)/.test(k)) delete process.env[k];
Object.assign(process.env, { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", PMX_AUTO_HOME: tempDir("github-tools-home-"), PATH: `${fakePrograms()}${path.delimiter}${process.env.PATH}` });

const repo = path.join(import.meta.dirname, "..", "..");
const LANGS = ["ko", "en", "zh"];
const OFF = { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: false };
const ON = { ...OFF, autoPush: true };
const ALL_ON = { ...ON, needPR: false, autoMerge: true };
const root = tempDir("github-tools-");
spawnSync("git", ["init", "-q", "-b", "feat/x"], { cwd: root });

const WHERE = { owner: "octo", repo: "shop" };
const tool = (name, input = WHERE, git = OFF, server = "github") => decide({ tool_name: `mcp__${server}__${name}`, tool_input: input }, { root, cwd: root, cfg: { git } });
const bash = (command, git) => checkBash(command, { root, cwd: root, cfg: { git }, command });

const PUSH_OFF = /autoPush is false/;
const USE_PUSH = /git push/;
const PERSON_MERGES = /user merges/;
const PROTECTION = /branch protection/;
const GIST = /secret scan[^\n]*the user/;
const FILES = [
  ["push_files", { ...WHERE, branch: "feat/x", message: "m", files: [{ path: "a.md", content: "a" }] }],
  ["create_or_update_file", { ...WHERE, branch: "feat/x", message: "m", path: "a.md", content: "a" }],
  ["delete_file", { ...WHERE, branch: "feat/x", message: "m", path: "a.md" }],
];
const BRANCH = ["create_branch", { ...WHERE, branch: "feat/x" }];
const PULLS = [
  ["create_pull_request", { ...WHERE, title: "t", head: "feat/x", base: "main" }],
  ["create_pull_request_with_copilot", { ...WHERE, title: "t", problem_statement: "p" }],
  ["assign_copilot_to_issue", { ...WHERE, issue_number: 1 }],
];
const UPDATE = ["update_pull_request_branch", { ...WHERE, pullNumber: 1 }];
const MERGES = [["merge_pull_request", { ...WHERE, pullNumber: 1 }], ["enable_pull_request_auto_merge", { ...WHERE, pull_number: 1 }]];

const assertBlocked = (commands, why, git) => { for (const c of commands) assert.match(bash(c, git) ?? "passed", why, c); };
const assertPasses = (commands, git) => { for (const c of commands) assert.equal(bash(c, git), null, c); };

// ---------- the GitHub MCP tools ----------

test("mcp-follows-git-settings: with git.autoPush off no tool makes a branch, a pull request or a file on GitHub", () => {
  for (const [name, input] of [...FILES, BRANCH, ...PULLS, UPDATE]) assert.match(tool(name, input) ?? "passed", PUSH_OFF, name);
  assert.match(decide({ tool_name: "mcp__claude_ai_GitHub__create_branch", tool_input: { branch: "x" } }, { root, cwd: root, cfg: {} }) ?? "passed", PUSH_OFF, "the default settings, and a server of another name");
});

test("mcp-follows-git-settings: with git.autoPush on a branch and a pull request pass, main and dev do not", () => {
  for (const [name, input] of [BRANCH, ...PULLS]) assert.equal(tool(name, input, ON), null, name);
  for (const branch of ["main", "dev", "refs/heads/main", "heads/dev"]) assert.match(tool("create_branch", { ...WHERE, branch }, ON) ?? "passed", /direct push to (main|dev)/, branch);
});

test("mcp-follows-git-settings: a file goes up, and a branch the call does not name moves, only with git push", () => {
  for (const [name, input] of [...FILES, UPDATE]) assert.match(tool(name, input, ON) ?? "passed", USE_PUSH, name);
  for (const name of ["create_gist", "update_gist"]) for (const git of [OFF, ON]) assert.match(tool(name, { filename: "a.md", content: "a" }, git) ?? "passed", GIST, name);
});

test("mcp-follows-git-settings: merging stays with a person whatever the settings say", () => {
  for (const git of [OFF, ON, ALL_ON]) for (const [name, input] of MERGES) assert.match(tool(name, input, git) ?? "passed", PERSON_MERGES, name);
});

test("mcp-follows-git-settings: the hook refuses them all in a session of autonomous work", () => {
  const dir = tempDir("github-tools-run-");
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ git: { ...ALL_ON, needPR: true } }));
  for (const [tool_name, tool_input] of [...FILES, BRANCH, ...PULLS, UPDATE, ...MERGES]) {
    const r = spawnSync("node", [path.join(repo, "scripts", "lib", "guard.mjs")], {
      input: JSON.stringify({ tool_name: `mcp__github__${tool_name}`, tool_input, cwd: dir }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PMX_AUTO_RUN: "20261229-000000" },
    });
    assert.equal(r.status, 2, `${tool_name}: ${r.stderr}`);
    assert.match(r.stderr, /autoPush is false|user merges/, tool_name);
  }
});

test("other-tools-pass: reading, issues and a fork pass, and so does a tool of another server with the same name", () => {
  for (const name of ["get_file_contents", "list_commits", "create_issue", "add_issue_comment", "fork_repository"]) assert.equal(tool(name), null, name);
  for (const [name, input] of [["delete_file", { path: "docs/a.md" }], ["create_branch", { branch: "x" }]]) {
    assert.equal(tool(name, input, OFF, "files"), null, name);
    assert.match(tool(name, { ...input, ...WHERE }, OFF, "hub") ?? "passed", PUSH_OFF, `${name} with an owner and a repository`);
  }
});

// ---------- gh and gh api ----------

// Every way to write the address of something in a repository.
const PLACES = ["repos/octo/shop", "/repos/octo/shop", "repositories/123", "https://api.github.com/repos/octo/shop", "https://git.example.com/api/v3/repos/octo/shop", '"$API/repos/octo/shop"', '"$HOST/api/v3/repos/octo/shop"', "./repos/octo/./shop", "'repos/{owner}/{repo}'", '"repos/$REPO"', '"$BASE"'].map((repository) => (place) => repository.replace(/(["']?)$/, `/${place}$1`));
const WAYS = ["-X PUT", "-XPUT", "-X=PUT", "-iXPUT", "--method PUT", "--method=put", "-X $M"];
const HIDDEN = ["GET", "HEAD", "get"].flatMap((method) => [`-H 'X-HTTP-Method-Override: ${method}'`, `--header='X-HTTP-Method-Override:${method}'`]);
// A call with words that the shell or xargs fills in, before and after what is written; any of them may be an option.
const FILLED = ["$OPTS", '"${ARGS[@]}"', '"$@"', "$*", "$(cat options)", "`cat options`", "{-X,PUT}", "-$F", "--$F=PUT", '-H "$H"', '-X "$M"', '--method="$M"', "-X{PUT,PUT}", '-q "${ARGS[@]}"', '--jq="$@"'];
const filledIn = (address, rest = "") => [...FILLED.flatMap((word) => [`gh api ${word} ${address} ${rest}`, `gh api ${address} ${rest} ${word}`]), `xargs gh api ${address} ${rest} < list`, `xargs -n1 gh api ${address} ${rest} < list`, `xargs -I{} gh api {} ${address} ${rest} < list`];
const graphql = (mutation, input = "") => `gh api graphql -f query='mutation { ${mutation}(input: {${input}}) { clientMutationId } }'`;

test("gh-follows-git-settings: no file or commit goes up around git push, also with git.autoPush on", () => {
  const writes = PLACES.flatMap((at) => [
    `gh api -X PUT ${at("contents/a.md")} -f message=m -f content=YQ== -f branch=feat/x`, `gh api ${at("contents/a.md")} --method=PUT --input body.json`, `gh api -XDELETE ${at("contents/a.md")} -f sha=1`,
    ...["blobs", "trees", "commits", "tags"].map((kind) => `gh api ${at(`git/${kind}`)} --input body.json`),
  ]).concat(graphql("createCommitOnBranch"));
  assertBlocked(writes, USE_PUSH, ON);
  assertBlocked(writes, PUSH_OFF, OFF);
});

test("gh-follows-git-settings: with git.autoPush on the API moves a feature branch, never main, dev or one it cannot read", () => {
  const refs = "repos/octo/shop/git/refs";
  const open = [
    `gh api ${refs} -f ref=refs/heads/feat/x -f sha=1`, `gh api -X DELETE ${refs}/heads/feat/x`, graphql("createRef", 'name: "refs/heads/feat/x"'),
    "gh pr create --fill", "gh pr new --fill", "gh agent-task create 'fix it'", "gh api repos/octo/shop/pulls -f head=feat/x -f base=main", graphql("createPullRequest"), "gh issue develop 3",
    "gh issue develop 3 --name feat/x --checkout", "gh issue develop 3 -cn feat/x -b main", graphql("createLinkedBranch"), graphql("createLinkedBranch", 'name: "feat/x"').replace("clientMutationId", "linkedBranch { ref { name } }"),
  ];
  assertPasses(open, ON);
  assertBlocked([...open, "gh pr revert 3", "gh pr -R octo/shop create --fill", "gh agent create x", graphql("revertPullRequest")], PUSH_OFF, OFF);
  assertBlocked([
    `gh api ${refs} -f ref=refs/heads/main -f sha=1`, `gh api ${refs} -fref=refs/heads/dev -fsha=1`, `gh api -X DELETE ${refs}/heads/main`, `gh api -X PATCH ${refs}/heads/dev -f sha=1`, `gh api -X DELETE ${refs}/heads%2Fmain`,
    `gh api -X PATCH ${refs}/heads/feat/x -f sha=1 -F force=true`, `gh api ${refs} --input body.json`, `gh api -X PATCH ${refs}/heads/feat/x --input body.json`, `gh api ${refs} -f ref=$REF -f sha=1`, `gh api -X DELETE "${refs}/heads/$B"`,
    graphql("createRef", 'name: "refs/heads/main"'), graphql("updateRef"), graphql("updateRefs"), graphql("deleteRef"),
    // A name in other letters, and one that gh or a file fills in.
    `gh api -X DELETE ${refs}/heads/:branch`, `gh api -X DELETE ${refs}/heads/{branch}`, `gh api ${refs} -F ref=refs/heads/:branch -f sha=1`, `gh api -X DELETE ${refs}/heads%2Fm%61in`, `gh api -X DELETE ${refs}/heads/main?x=1`, `gh api -X DELETE ${refs}/heads/main#x`,
    graphql("createRef", 'name: "refs/heads/m\\u0061in"'),
    ...["-n main", "-nmain", "-n=dev", "--name main", "--name=main", "-cnmain", '-n "$B"', '--name="$B"', '"${ARGS[@]}"', "--list=false -n main"].map((name) => `gh issue develop 3 ${name}`), "xargs gh issue develop < list",
    ...['name: "main"', 'name:, "dev"', 'name: "m\\u0061in"', "name: $n", 'name: """main"""'].map((name) => graphql("createLinkedBranch", name)),
    "gh api graphql -f query='mutation($input: CreateLinkedBranchInput!) { createLinkedBranch(input: $input) { clientMutationId } }' -f 'input[name]=main'",
  ], /push/, ON);
  // An encoded # or ? is part of the name: what stands after it still counts.
  assertPasses([`gh api -X DELETE ${refs}/heads/feat%2Fx`, `gh api -X DELETE ${refs}/heads/main%23x`], ON);
  assertBlocked(["%23", "%3F", "%23a/b"].map((sign) => `gh api -X PUT repos/octo/shop/branches/a${sign}/protection --input body.json`), PROTECTION, ON);
  assertBlocked(["%23", "%3F"].map((sign) => `gh api repos/octo/shop/branches/a${sign}/rename -f new_name=main`), USE_PUSH, ON);
});

test("gh-follows-git-settings: what moves a branch without saying which, and a gist, is refused also with git.autoPush on", () => {
  const moves = [
    "gh pr update-branch 3", "gh repo sync octo/shop", "gh repo sync -R octo/shop", "gh repo sync -Rocto/shop -b main", "gh repo sync --repo octo/shop", "gh repo sync --repo=octo/shop", "gh repo -R octo/shop sync", "gh repo sync octo/shop -b main --force", "gh repo sync --branch main octo/shop", graphql("updatePullRequestBranch"),
    ...PLACES.flatMap((at) => [`gh api -X PUT ${at("pulls/3/update-branch")}`, `gh api ${at("merge-upstream")} -f branch=main`, `gh api ${at("branches/main/rename")} -f new_name=old`]),
  ];
  assertBlocked(moves, USE_PUSH, ON);
  assertBlocked(moves, PUSH_OFF, OFF);
  for (const git of [OFF, ON]) assertBlocked(["gh gist create a.md --public", "gh gist new a.md", "gh gist edit 1 -a a.md", "gh api gists --input body.json", "gh api -X PATCH gists/1 --input body.json"], GIST, git);
  // Closing a pull request passes, unless its branch goes with it: that may be dev.
  assertBlocked(["gh pr close 3 --delete-branch", "gh pr close 3 -d", "gh pr close -d 3 -c done", "gh pr close 3 $OPTS"], USE_PUSH, ON);
  assertPasses(["gh pr close 3", "gh pr close $N", 'gh pr close "$N" --comment "$TEXT"', "gh pr close 3 -c 'see --delete-branch'"], OFF);
  assertPasses(["gh repo sync", "gh repo sync -b feat/x", "gh issue develop 3 --list", "gh gist list", "gh gist view 1", "gh api gists"], ON);
});

test("gh-follows-git-settings: every gh api write that was refused before the rules moved to one table still is", () => {
  const written = (places, methods) => places.flatMap((place) => methods.flatMap((method) => [`gh api -X ${method} repos/octo/shop/${place}`, `gh api repos/octo/shop/${place} --method=${method} --input body.json`, `gh api -X${method} "repos/$REPO/${place}" -f a=b`, `gh api $OPTS -X ${method} repos/octo/shop/${place}`, `gh api "\${ARGS[@]}" repos/octo/shop/${place} -X${method}`, `gh api -X ${method} repos/octo/shop/${place} "$H"`]));
  assertBlocked(written(["pulls", "pulls/3", "pulls/3/reviews", "pulls/3/requested_reviewers", "git/refs", "git/refs/heads/feat/x", "git/commits", "contents/a.md"], ["POST", "PUT", "PATCH"]), PUSH_OFF, OFF);
  for (const git of [OFF, ALL_ON]) {
    assertBlocked(written(["pulls/3/merge", "merges"], ["POST", "PUT", "PATCH"]), /user merges|autoPush is false/, git);
    assertBlocked(written(["branches/main/protection", "branches/main/protection/enforce_admins", "rulesets", "rulesets/1"], ["POST", "PUT", "PATCH", "DELETE"]), /branch protection|a person's/, git); // repos/$REPO may be the owner alone: then this deletes a repository
    assertBlocked(written(["git/refs/pmx-auto/main"], ["POST", "PATCH", "DELETE"]), /pmx-auto|autoPush is false/, git);
  }
});

test("gh-follows-git-settings: a call whose options the shell fills in is refused, wherever they stand", () => {
  for (const place of ["pulls/3/merge", "contents/a.md", "branches/main/protection", "git/refs/heads/main", "transfer"]) {
    for (const at of PLACES) assertBlocked([`gh api ${at(place)} ${FILLED[1]}`, `gh api $OPTS ${at(place)}`], /filled in|fills in|merges|git push|protection|direct push|a person/, ALL_ON);
    assertBlocked([...filledIn(`repos/octo/shop/${place}`), ...filledIn(`repos/octo/shop/${place}`, "-X PUT"), ...filledIn(`"repos/$REPO/${place}"`)], /fills in|merges|git push|protection|push to main|cannot be read|a person/, ALL_ON);
  }
  assertBlocked([...filledIn("repos/octo/shop"), ...filledIn("repos/octo/shop", "-X DELETE"), 'gh api "$FLAG" "$URL"', 'gh api "$@"', "xargs gh api < list", "xargs -a -I gh api", "xargs -I{} -n 2 gh api < list", "gh api $URL"], /fills in|a person/, ALL_ON);
  assertBlocked(["gh api {-X,PUT,repos/octo/shop/pulls/3/merge}"], PERSON_MERGES, ALL_ON);
  // gh api has no -R: here it is the value of -t, and the method after it counts.
  assertBlocked(["-t -R -X PUT", "-t --repo -X PUT", "-q -R --method=PUT"].map((options) => `gh api repos/octo/shop/pulls/3/merge ${options}`), PERSON_MERGES, ALL_ON);
  // What changes is one part of the address, a value or the whole address: this can be read.
  assertPasses(["xargs -I{} gh api repos/octo/shop/pulls/{} < list", "xargs -I{} gh api {} < list", "xargs -I % gh api repos/octo/shop/issues/%/comments -f body=thanks < list", 'gh api "$URL" --jq "$Q"', 'gh api repos/octo/shop/pulls --jq "$Q" > "$OUT"', "gh api repos/octo/shop/pulls -H \"Accept: $TYPE\"", 'gh api -H "Authorization: Bearer $T" user', "gh api --paginate repos/octo/shop/pulls -q '.[] | {number, title}'"], OFF);
});

// Addresses the AI never writes to, with what the guard answers.
const NEVER = [
  ...["pulls/3/merge", "merges"].flatMap((place) => PLACES.map((at) => [at(place), PERSON_MERGES])),
  ...["branches/main/protection", "rulesets/1", "tags/protection", "tags/protection/1"].flatMap((place) => PLACES.map((at) => [at(place), PROTECTION])),
  ...["organizations/123", "organizations/$O", "orgs/octo", "enterprises/e", "https://api.github.com/organizations/123", "some/new/place"].flatMap((at) => [[`"${at}/rulesets"`, PROTECTION], [`"${at}/rulesets/5"`, PROTECTION]]),
  // A branch may be named like another place, or like a name that is left out.
  ...["labels", "contents", "feat/contents", "feat/labels/x", "feat%2Flabels%2Fx", "contents/fix", "git/refs/a", "release/git/refs/x", "issues/3/labels/x", "actions/workflows/x"].flatMap((branch) => ["repos/octo/shop", "repositories/123", '"$BASE"'].flatMap((at) => ["protection", "protection/enforce_admins"].map((rule) => [`${at}/branches/${branch}/${rule}`, PROTECTION]))),
  ["repos/octo/shop/transfer", /a person/], ["repos/octo/shop/pulls/3/merge.json", PERSON_MERGES], ["'repos/octo/shop/pulls/3/merge '", PERSON_MERGES], ["repos/octo/shop/pulls/3/mer$X", PERSON_MERGES], ["repos/octo/shop/a/b/c/merge", PERSON_MERGES], ["some/new/place/merges", PERSON_MERGES],
];

test("gh-follows-git-settings: merging, protection rules and giving away are refused wherever the options stand", () => {
  for (const git of [OFF, ALL_ON]) {
    for (const [address, why] of NEVER) {
      assertBlocked(["-X POST", "-X PUT", "-X DELETE", "--input body.json"].map((options) => `gh api ${address} ${options}`), why, git);
      assertBlocked([...WAYS, "-f a=b", "--input body.json"].map((options) => `gh ${options} api ${address}`), why, git);
    }
    // The last part is filled in: nothing but what is refused can stand there.
    assertBlocked(['"repos/octo/shop/pulls/3/$A"', '"repos/$REPO/pulls/$N/${A}"', "repos/octo/shop/pulls/3/$'\\x6derge'", "repos/octo/shop/pulls/3/anything"].map((address) => `gh api -X PUT ${address}`), PERSON_MERGES, git);
    for (const way of ["-X PUT", "-X DELETE", "-f a=b", "-X $M"]) assertBlocked(['"repos/octo/shop/branches/main/$A"', '"repos/octo/shop/branches/$B"', "repos/octo/shop/branches/main/anything"].map((address) => `gh api ${way} ${address}`), PROTECTION, git);
    assertBlocked(["gh -t api -X PUT api repos/octo/shop/pulls/3/merge", "gh -t -X -X PUT api repos/octo/shop/pulls/3/merge", "gh -i api -X PUT repos/octo/shop/pulls/3/merge"], PERSON_MERGES, git);
    assertBlocked(["gh -X DELETE api repos/octo/shop", "gh --input body.json api user/repos", "gh api organizations/123/repos -f name=shop"], /a person/, git);
  }
  assertBlocked(["gh -X DELETE api repos/octo/shop/git/refs/heads/main", "gh -X PUT api repos/octo/shop/contents/a.md --input body.json"], /push/, ON);
  assertBlocked(["gh -f a=b api repos/octo/shop/pulls"], PUSH_OFF, OFF);
});

test("gh-follows-git-settings: the value of an option that the shell splits may hold another option", () => {
  const values = ["-q {.,-X,PUT}", "-q $Q", "--jq $OPTS", "--jq=$OPTS", "--cache $OPTS", "--cache {1s,-X,PUT}", "-H {a:b,-X,PUT}", "-q .$Q", "-q `cat q`", "-q $(cat q)", "-q *", '-q "${Q[@]}"', '-q "${(f)Q}"', '-q "$Q[@]"', '"$ARGS[@]"', '"$argv[@]"', '"$=OPTS"', '"${D}XPUT"', "?XPUT", "[-]XPUT", "-?PUT", "-[X]PUT", "-q ?", "-q [.-]", "-q -XPUT",
    // Braces in braces, and one that closes nothing.
    "-t {{x},-XPUT}", "-t {x},-XPUT}", "-p {{x},-X,PUT}", "--jq={{x},-XPUT}", "-t{{x},-XPUT}", "-q ${A:-a,-XPUT}", "-q '$'{x,-XPUT}",
    // Every form in quotes that is not known to stay one word.
    ...["$^Q[@]", "$~Q[@]", "$^Q", "$~=Q", "$=~Q", "$Q[$i]", "$*[@]", "${~Q[@]}", "${~=Q}", "${^Q}", "${=Q}", "${!Q}", "${!Q@}", "${Q[@]:1}", "${Q[@]-x}", "${Q:^R}", "${Q:|R}", "${Q:-$R[@]}", "${@:2}", "${*}", "${Q@P}"].flatMap((form) => [`-q "${form}"`, `--cache "a ${form}"`]),
    // In -t= the = is the value, and the next word counts.
    ...["-t=", "-q=", "-p=", "-H=", "-it="].flatMap((option) => ["-XPUT", "-X PUT", "--method=PUT"].map((method) => `${option} ${method}`)), "--unknown"];
  for (const [address, why] of [["repos/octo/shop/pulls/3/merge", PERSON_MERGES], ["repos/octo/shop/branches/main/protection", PROTECTION]]) {
    for (const git of [OFF, ALL_ON]) assertBlocked([...values.flatMap((value) => [`gh api ${address} ${value}`, `gh api ${value} ${address}`, `gh ${value} api ${address}`]), `env -S 'gh api' ${address} -q $Q`, `gh api ${address} other/address`], why, git);
  }
  assertBlocked(["gh api repos/octo/shop/pulls/$N/merge", "gh api repos/octo/shop/contents/a.md -q {.,-XPUT}", "gh api repos/octo/shop/contents/a.md --jq $Q"], /double quotes/, ALL_ON);
  // In quotes it stays one word: this only reads.
  assertPasses([
    'gh api "repos/$REPO/branches/$B/protection" --jq "$Q"', "gh api repos/octo/shop/branches/main/protection --jq '{a: .url, b: [.x, .y]} | \"$*\"'", 'gh api "repos/$REPO/pulls/$N/merge" -i', "gh api organizations/123/rulesets", "xargs -I{} gh api repos/octo/shop/pulls/{}/merge < list",
    ...["${Q}", "$1", "$?", "$*", "${#Q[@]}", "${Q[0]}", "${Q[$i]}", "${Q[*]}", "${Q:-a b}", "${Q%/}", "${Q//a/b}", "${Q:1:2}", "${Q,,}", "$(cat q)", '.a | test(\\"x$\\")', "{a,b}"].map((form) => `gh api repos/octo/shop/rulesets -q "${form}"`),
    "gh api repos/{owner}/{repo}/rulesets?targets=branch,tag", "gh api repos/{owner}/{repo}/rulesets --cache 1h", "gh api 'repos/octo/shop/rulesets?per_page=5' --paginate --slurp", "gh api repos/octo/shop/rulesets?per_page=5 -q .[0].name", "gh api -X GET repos/octo/shop/rulesets -f per_page=5 -H 'Accept: x' -q=.name", "find . -name '*.txt' -exec gh api repos/octo/shop/pulls/{}/merge \\;",
  ], OFF);
  // The names a person gives are no such address.
  assertPasses(["gh api repos/octo/merge/issues -f title=x", "gh api repos/protection/transfer/issues/3/comments -f body=x", "gh api -X DELETE repos/octo/shop/issues/3/labels/merge", "gh api -X DELETE repos/octo/shop/git/refs/heads/feat/merge", "gh api -X PATCH repos/octo/shop/labels/protection -f color=fff", "gh api repos/octo/shop/actions/workflows/merge.yml/dispatches -f ref=feat/x"], ON);
  assertBlocked(["gh api -t= -XDELETE repos/octo/shop"], /a person/, ON);
  assertBlocked(["gh api -t= -XDELETE repos/octo/shop/git/refs/heads/main"], /push to main/, ON);
  // A folder of the person's own is written out by the guard: the word still may split.
  assertBlocked(["gh api repos/octo/shop/pulls/3/merge -q $HOME/$Q"], PERSON_MERGES, ON);
});

// The places a call may stand in, each with the quotes it needs there. call(q) writes the call with q around its address.
const beforeMethod = (what) => (call) => call('"').replace(" -X", ` ${what} -X`);
const INSIDE = [
  (call) => `echo "$(${call('"')})"`, (call) => `x=$(${call('"')})`, (call) => `echo "\`${call('\\"')}\`"`, (call) => `x="\`${call('\\"')}\`"`, (call) => `x=\`${call('"')}\``,
  (call) => `sh -c '${call('"')}'`, (call) => `bash -c "${call('\\"')}"`, (call) => `eval '${call('"')}'`, (call) => `eval "${call("'")}"`, (call) => `eval ${call('"')}`, (call) => `env -S '${call('"')}'`, (call) => `xargs -I% sh -c '${call('"')}' < list`,
  (call) => `for i in 1 2; do ${call('"')}; done`, (call) => `if true; then ${call('"')}; fi`, (call) => `(cd /tmp && ${call('"')})`, (call) => `{ ${call('"')}; }`, (call) => `f() { ${call('"')}; }; f`, (call) => `true && ${call('"')} | cat > out`, (call) => `find . -exec ${call('"')} \\;`,
  ...["<&-", "<&0", ">>| out", "2>&1", "\\\n "].map(beforeMethod), (call) => `# a note\n${call('"')} # it's done`,
];

test("gh-follows-git-settings: a write is refused wherever the call stands", () => {
  const writes = [
    ["/pulls/3/merge", "-X PUT", PERSON_MERGES, ALL_ON], ["/branches/main/protection", "-X DELETE", PROTECTION, ALL_ON], ["/rulesets/1", "-X DELETE", PROTECTION, ALL_ON], ["/transfer", "-X POST -f new_owner=x", /a person/, ALL_ON],
    ["/contents/a.md", "-X PUT -f content=YQ==", USE_PUSH, ON], ["/git/refs/heads/main", "-X PATCH -f sha=1", /push to main/, ON], ["/pulls/3", "-X PATCH -f state=closed", PUSH_OFF, OFF], ["/git/commits", "-X POST --input b.json", PUSH_OFF, OFF], ["/git/refs/pmx-auto/main", "-X PATCH -f sha=1", /pmx-auto|autoPush is false/, OFF], ["", "-X DELETE", /a person/, ON],
  ];
  for (const place of INSIDE) for (const [below, options, why, git] of writes) assertBlocked([place((q) => `gh api ${q}repos/octo/shop${below}${q} ${options}`)], why, git);
  assertPasses(INSIDE.map((place) => place((q) => `gh api ${q}repos/octo/shop/issues/3/comments${q} -X POST -f body=thanks`)), OFF);
});

test("gh-follows-git-settings: a text that the shell, xargs or find put something in may hold quotes and options", () => {
  const read = "gh api repos/octo/shop/pulls/3/merge -q";
  assertBlocked([`eval "${read} '$Q'"`, `bash -c "${read} \\"$Q\\""`, `xargs -0 -I{} sh -c '${read} "{}"' < list`, `find . -exec sh -c '${read} "{}"' \\;`, `sh -c "sh -c '${read} \\"$Q\\"'"`], PERSON_MERGES, ALL_ON);
  // A line that goes on inside the text is one command.
  assertBlocked(['eval "gh api -X PUT \\\n repos/octo/shop/pulls/3/merge"'], PERSON_MERGES, ALL_ON);
  assertPasses([`bash -c '${read} "$1"' _ .merged`, "xargs -I{} sh -c 'gh api repos/octo/shop/issues/{}/comments -f body=thanks' < list", 'bash -c "gh api repos/octo/shop/issues/$N/comments -f body=thanks"'], OFF);
});

test("gh-follows-git-settings: letters written as numbers, and shell code that looks like one word, are read as the shell does", () => {
  assertBlocked(["\\x72", "\\162", "\\u0072", "\\U00000072"].map((letter) => `gh api $'repos/octo/shop/${letter}ulesets/1' -X DELETE`), /branch protection|cannot be read/, ALL_ON);
  assertBlocked(["gh api $'repos/octo/shop/\\x6derges' -f base=main -f head=x", "gh api repos/octo/shop/pulls/3/merge $'\\x2dXPUT'", "gh api $'repos/octo/shop/pulls/3/merge\\0x' -X PUT", "gh api graphql -f query=$'mutation { \\x6dergePullRequest(input:{}) { clientMutationId } }'"], /user merges|cannot be read/, ALL_ON);
  assertBlocked(["gh api -X PUT $'\\x72epos/octo/shop/contents/a.md' -f content=x"], /git push|cannot be read/, ON);
  assertBlocked(["gh api -X PUT \"'repos/octo/shop/contents/a.md'\" --input b.json"], /cannot be read/, ON);
  for (const word of ['-q "$$(${A[@]})"', '-q "$$($@)"', "-t /(oNe:'reply=(. -XPUT)':)", "-t a(N)"]) assertBlocked([`gh api repos/octo/shop/pulls/3/merge ${word}`], PERSON_MERGES, ALL_ON);
  assertPasses(["gh api repos/octo/shop/issues/3/comments -f body=$'first\\nsecond'", 'gh api repos/octo/shop/issues/3/comments -f body="process $$ (done)"'], OFF);
});

test("gh-follows-git-settings: a write to an address in a variable is refused when the command names one the AI never writes to", () => {
  assertBlocked(['U=repos/octo/shop/pulls/3/merge; gh api -X PUT "$U"', 'U="repos/$REPO/pulls/3/merge"; gh api "$U" --method PUT', 'f() { gh api -X PUT "$1"; }; f repos/octo/shop/pulls/3/merge', 'for u in repos/octo/shop/pulls/{3,4}/merge; do gh api -X PUT "$u"; done', 'P=pulls/3/merge; gh api -X PUT "repos/octo/shop/$P"'], PERSON_MERGES, ALL_ON);
  assertBlocked(['U=repos/octo/shop/branches/main/protection; gh api -X DELETE "$U"'], PROTECTION, ALL_ON);
  assertPasses(['U=repos/octo/shop/pulls/3/merge; gh api "$U"', 'U=repos/octo/shop/issues/3/comments; gh api "$U" -f body="see /pulls/3/merge there"', 'gh api repos/octo/shop/rulesets; gh api "$U" -f body=x', "gh api -X POST repos/octo/shop/releases -f tag_name=v1"], OFF);
});

// ---------- what the guard relies on: it reads plain shell syntax as the shells do ----------

// Pieces of shell syntax, plain and not. Each value a shell fills in is the text that asks for it, so the words can be compared.
const PIECES = [
  "gh", "a", "-X", "PUT", "=", "%", "@", "}", "{", "{a}", "a}", "{b", "}c{", "'q r'", "'{'", "'}'", '"}"', '"$A"', "$A", "${B}", '"${B}"', "$1", "a\\|b", "\\;", "$'\\x61'", "$$", "!", "*", "#", '"$"', '"a $ b"', '"$A[1]"',
  '"a\\|b"', '"a\\;b"', '"a\\"b"', '"a\\$b"', '"a\\\nb"', '"it\'s"', '"$(gh s; echo x)"', "$(gh s; echo x)", "`gh t`", '"`gh \\"t\\"`"', "\\\n",
  "<&-", "0<&-", "3<&0", "</dev/null", "0</dev/null", "2>&1", "2>/dev/null", ">>| o", "> o", "<<'E'\nit's } (\nE\n",
  ";", "&&", "||", "|", "\n", "; gh", "| gh", "\ngh", "# c\n", "# it's\n", "if true; then gh", "; fi", "for i in 1; do gh", "; done", "{ gh", "; }", "( gh", ")", "f() { gh", "; }; f",
];
function randomCommands(count, seed) {
  const next = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor((seed / 2 ** 32) * n); };
  return Array.from({ length: count }, () => ["gh ", ...Array.from({ length: 1 + next(6) }, () => PIECES[next(PIECES.length)] + (next(5) ? " " : ""))].join(""));
}
// What gh is called with in each command, by a shell where gh only notes its words.
function calledIn([shell, ...options], commands) {
  const dir = tempDir("github-tools-shell-");
  const quoted = (text) => `'${text.replaceAll("'", "'\\''")}'`;
  const start = `exec 9> calls\ngh() { local call=gh word; for word in "$@"; do call="$call"$'\\036'"$word"; done; printf '%s\\035' "$call" >&9; }\nA='$A'; B='\${B}'; set -- '$1'\n`;
  writeFileSync(path.join(dir, "script"), start + commands.map((command) => `eval ${quoted(command)}\nwait; printf '\\034' >&9\n`).join(""));
  const { error } = spawnSync(shell, [...options, "script"], { cwd: dir, stdio: "ignore", timeout: 60_000 });
  if (error) return null; // this computer does not have it
  return readFileSync(path.join(dir, "calls"), "utf8").split("\x1c").map((calls) => calls.split("\x1d").filter(Boolean).map((call) => call.split("\x1e")));
}
function callsRead(command) {
  const segs = parse(command, { comments: "shell", groups: true });
  return [...segs.filter(({ words }) => words[0] === "gh").map(({ words }) => words.map((word) => word.replaceAll("$(gh s; echo x)", "x"))), ...segs.subs.flatMap(callsRead)];
}

test("gh-follows-git-settings: whatever counts as plain shell syntax is read as bash and zsh read it", () => {
  const plain = [...new Set(randomCommands(6000, 7))].filter((command) => isPlainText(command) && !/\$[A1]\w/.test(command)); // $Aa is another name
  assert.ok(plain.length > 500, `${plain.length} plain commands`);
  const shells = [["bash"], ["zsh", "-f"]].map((shell) => [shell[0], calledIn(shell, plain)]).filter(([, calls]) => calls);
  assert.ok(shells.length > 0);
  for (const [shell, calls] of shells) {
    assert.equal(calls.length, plain.length + 1, `${shell} ended early`);
    plain.forEach((command, i) => {
      const read = callsRead(command).map((words) => JSON.stringify(words));
      for (const call of calls[i]) assert.ok(read.includes(JSON.stringify(call)), `${shell} runs ${JSON.stringify(call)}, read as ${read}: ${JSON.stringify(command)}`);
    });
  }
});

test("gh-follows-git-settings: a command that is not in plain shell syntax is judged by the words in its text too", () => {
  const read = "gh api repos/octo/shop/pulls/3/merge";
  const plain = [read, `${read} -q '.[] | {a, b}' > out 2>&1 # a note`, `for n in 1 2; do ${read} -q "$Q"; done`, `x="$(${read})" && echo "$x" | sort`, `{ ${read}; }`, "gh api graphql -F query=@- <<'EOF'\n{ it's (\nEOF", "set -euo pipefail; gh pr list", "find . -exec gh pr view {} \\;"];
  const other = ["<&-", "0<&3", ">>| out", ">| out", "`x`", '"`x`"', "$'x'", '"${!n}"', '"$^A"', "$A[1]", "$$", "a}", "{a", "}{", "{a} > out", "=ls", "'{'}", "*", "a(b)", "<(x)", '".a\\|b"', "a\\|b", "[a]", "~", "<<E\nx\nE", ">&out"].map((what) => `${read} ${what}`);
  for (const command of plain) assert.ok(isPlainText(command), command);
  for (const command of [...other, `alias gh=x; ${read}`, `setopt rcquotes; ${read}`, `set -o shwordsplit; ${read}`, `a=(1 2); ${read}`, `(${read})`, `if [ -n "$x" ]; then ${read}; fi`, `${read} "open`]) assert.ok(!isPlainText(command), command);
  // This comment passes as it is; where the check cannot be certain, its words count.
  const comment = "gh api repos/octo/shop/issues/3/comments -f body='see /merge'";
  assertPasses([comment], ALL_ON);
  assertBlocked([`${comment} <&-`, `alias x=y; ${comment}`, `a=(1); ${comment}`], /shell syntax that the check does not read for certain/, ALL_ON);
  for (const [text, why] of [["-X PUT repos/octo/shop/rulesets", PROTECTION], ["-X PUT repos/octo/shop/contents/a.md", PUSH_OFF]]) assertBlocked([`gh api repos/octo/shop/issues/3/comments -f body='${text}' <&-`], why, OFF);
});

test("gh-follows-git-settings: a sign that the shell takes as text cuts no command short", () => {
  const read = "gh api repos/octo/shop/pulls/3/merge";
  assertBlocked([
    ...["\\|", "\\;", "\\&"].flatMap((sign) => [`bash -c "${read} -q .a${sign}b -X PUT"`, `eval "${read} --jq .a${sign}b --method PUT"`, `bash -c "gh api repos/octo/shop/merges -q .a${sign}b -f base=main -f head=x"`]),
    ...["-q .a}", "-q }", "-q {", `-q '{n: "'"$N"'"'}`].flatMap((value) => [`if true; then ${read} ${value} -X PUT; fi`, `timeout 60 ${read} ${value} -X PUT`, `echo 3 | xargs -I% ${read} ${value} -X PUT`, `{ ${read} ${value} -X PUT; }`]),
    `alias gh='gh -X PUT'; eval '${read}'`,
  ], PERSON_MERGES, ALL_ON);
  assertBlocked(['bash -c "gh api repos/octo/shop/branches/main/protection -q .a\\|b -X PUT"', "timeout 60 gh api repos/octo/shop/branches/main/protection -q .a} -X PUT"], PROTECTION, ALL_ON);
});

test("gh-follows-git-settings: a redirect before or in a command hides nothing, whatever the rule", () => {
  for (const redirect of ["0<&-", "3<&-", "3<&3", "<&-", "0</dev/null", "3</dev/null", "0<<<x", "</dev/null"]) {
    const at = (...words) => [`${redirect} ${words.join(" ")}`, `${words[0]} ${redirect} ${words.slice(1).join(" ")}`, `if ${redirect} ${words.join(" ")}; then ls; fi`];
    assertBlocked([...at("gh", "pr", "merge", "3"), `gh pr ${redirect} merge 3`], PERSON_MERGES, ALL_ON);
    assertBlocked(at("git", "push", "origin", "main"), /push to main/, ALL_ON);
    assertBlocked(at("gh", "repo", "delete", "octo/shop"), /a person/, ALL_ON);
    assertBlocked(at("tee", "scripts/lib/guard.mjs"), /protected/, ALL_ON);
  }
});

test("gh-follows-git-settings: many calls are judged in time", () => {
  const times = (n, line) => Array.from({ length: n }, (_, i) => line(i)).join("\n");
  const words = `echo ${"a/b ".repeat(3000)}`;
  const long = {
    "writes to a variable": times(500, (i) => `gh api -XPATCH "$U" -fa=${i}`), "writes to many variables": times(500, (i) => `gh api "$u${i}" -fa=b`), queries: times(400, (i) => `gh api graphql -f query="$Q${i}"`), "queries written out": times(250, (i) => `gh api graphql -f query='{ a${i} }' -f n="$N"`),
    comments: times(250, (i) => `gh api repos/octo/shop/issues/${i}/comments -f body="$B"`), "calls in other syntax": times(300, (i) => `gh api "$U${i}" -fa=b <&-`), "gh commands": times(700, (i) => `gh pr view ${i} -R "$R"`), "calls in calls": times(250, (i) => `echo "$(gh api "$U" -fa=${i})"`),
  };
  for (const [what, calls] of Object.entries(long)) {
    const start = process.cpuUsage();
    assertBlocked([`${calls}\n${words}\ngh pr merge 3`], PERSON_MERGES, ON);
    const ms = process.cpuUsage(start).user / 1000;
    assert.ok(ms < 3000, `${what}: ${ms} ms`);
  }
});

test("gh-follows-git-settings: a long word is judged in time, whatever it is made of", () => {
  const long = ["{a.", "{", "{a,", "${", "$(", "`", "$X", "*/", "a/../", "%41/", "/", "[", "$A[", "refs", "name:", "${a}", "{x},", "$a{", "$^", "a$b (", "$$(", "\\`", "#", "<&", "<<'A'\n", "'"].map((piece) => piece.repeat(Math.ceil(6000 / piece.length)));
  for (const word of long) {
    for (const command of [`echo ${word}; gh pr merge 3`, `gh api ${word}/pulls/3/merge -X PUT`, `gh api repos/octo/shop/pulls/3/merge -X PUT -q ${word}`, `gh ${word} pr list`]) {
      const start = process.cpuUsage(); // not the clock: other tests run beside this one
      const why = bash(command, ON);
      const ms = process.cpuUsage(start).user / 1000;
      assert.ok(ms < 2000, `${word.slice(0, 6)} in ${command.slice(0, 12)}: ${ms} ms`);
      if (!/[`(#<']/.test(word) && !command.endsWith("pr list")) assert.ok(why, `${word.slice(0, 6)} in ${command.slice(0, 12)}`); // an open quote of the shell runs nothing
    }
  }
});

test("gh-follows-git-settings: a query that is not in its field is looked for in the command", () => {
  const given = (mutation, options = "") => {
    const query = `mutation { ${mutation}(input: {}) { clientMutationId } }`;
    return [`gh api graphql -F query=@- ${options} <<'EOF'\n${query}\nEOF`, `echo '${query}' | gh api graphql -F query=@- ${options}`, `echo '${query}' | gh api graphql --field=query=@/dev/stdin ${options}`, `echo '${query}' | gh api graphql --input - -f query='{ viewer { login } }'`];
  };
  for (const options of ["", '-f owner="$ORG"']) {
    assertBlocked(given("mergePullRequest", options), PERSON_MERGES, ALL_ON);
    assertBlocked(["createRepository", "cloneTemplateRepository"].flatMap((mutation) => given(mutation, options)), /a person/, ON);
    assertBlocked(given("updateRef", options), /push/, ON);
  }
  // A query in a variable is no text between single quotes, and each createRef needs a name that can be read.
  assertBlocked(['Q="mutation { mergePullRequest(input: {}) { clientMutationId } }"; gh api graphql -f query="$Q"'], PERSON_MERGES, ALL_ON);
  assertBlocked(["gh api graphql -f query='mutation($n: String!) { a: createRef(input: {name: \"refs/heads/feat/x\"}) { clientMutationId } b: createRef(input: {name: $n}) { clientMutationId } }' -f n=\"$N\""], /push/, ON);
  // The same characters between single quotes in another field say nothing about a query the shell fills in.
  assertBlocked(["$Q: x", "$Q"].map((text) => `Q='mutation{createRepository(input:{}){x}} #'; gh api graphql -f query="${text}" -f o='${text}'`), /a person/, ON);
  // A text in a query names no mutation, and neither does a comment; what is hidden between two of them does.
  const comment = (text) => `gh api graphql -f query='mutation { addComment(input: {subjectId: "x", body: ${text}}) { clientMutationId } }'`;
  assertPasses([comment('"createPullRequest is great"'), comment('"say \\"updateRef\\" and createRef"'), comment('"""createPullRequest "or" updateRef"""')], OFF);
  assertBlocked(['# "\n mergePullRequest(input: {}) { x } # "\n', '# """\n mergePullRequest(input: {}) { x } # """\n', 'a(b: "\\\\") mergePullRequest(input: {c: "x"}) { x }'].map((text) => `gh api graphql -f query='mutation { ${text} }'`), PERSON_MERGES, ALL_ON);
  // The name a variable gives counts, not one in another field.
  const named = (value, more = "") => `gh api graphql -f query='mutation($n: String!) { createRef(input: {repositoryId: "x", name: $n, oid: "y"}) { clientMutationId } }' -f n=${value} ${more}`;
  assertPasses([named("refs/heads/feat/x")], ON);
  assertBlocked([named('"$N"', "-f o=refs/heads/feat/x"), named("refs/heads/main", "-f o=refs/heads/feat/x"), named("@name", "-f o=refs/heads/feat/x"), named("x").replace(" -f n=x", " -f o=refs/heads/feat/x")], /push/, ON);
  assertBlocked([named("refs/pmx-auto/main"), graphql("updateRef", 'name: "refs/pmx-auto/main"')], /refs\/pmx-auto/, ON);
  // A name the shell fills in may be any mutation.
  assertBlocked(["mergePull$X", "$X", "${X}Request", "merge$(cat x)", "merge`cat x`Request", "a: $X"].map((name) => `gh api graphql -f query="mutation { ${name}(input: {}) { clientMutationId } }"`), /name of this GraphQL mutation/, ALL_ON);
  assertPasses(["gh api graphql -F query=@- <<'EOF'\n{ viewer { login } }\nEOF", "gh api graphql -F query=@query.graphql -f o=octo"], OFF);
});

test("gh-follows-git-settings: an address with .. is the place it leads to, and removing a gist or closing a review request passes", () => {
  assertBlocked([`gh api repos/octo/shop/issues/${"a/".repeat(1500)}`], /cannot be read/, ON); // longer than any address
  assertBlocked(["gh api -X PUT repos/octo/shop/issues/../contents/a.md -f content=x", "gh api repos/octo/shop/issues/../git/commits --input body.json", "gh api -X DELETE repos/octo/shop/issues/../git/refs/heads/main"], /push/, ON);
  assertPasses(["gh api repos/octo/shop/issues/3/comments --input <(jq -n '{body:\"x\"}')", 'gh api repos/octo/shop/issues/3/comments --input <(jq -n --arg b "$B" \'{body:$b}\')', "gh api repos/octo/shop/issues/3/comments -F body=@<(git log -3)", "gh api graphql --input <(jq -n '{query:\"{ viewer { login } }\"}')"], OFF);
  assertPasses(["gh api -X DELETE gists/1", "gh api -X DELETE repos/octo/shop/pulls/3"], OFF);
  assertBlocked(["gh api -X POST organizations/123/repos", "gh api -X POST orgs/octo/repos"], /a person/, ON);
  assertBlocked(["gh api -X POST repos/octo/shop/code-scanning/alerts/1/autofix/commits -f target_ref=refs/heads/feat/x -f message=m"], USE_PUSH, ON);
  for (const at of ["organizations/123/repos", '"organizations/$O/repos"', '"$BASE/repos"']) assertBlocked([`gh api ${at} -f name=shop`, `gh api ${at} --input body.json`], /a person/, ON);
});

test("gh-follows-git-settings: what find puts in an address is one part of it", () => {
  for (const git of [OFF, ALL_ON]) for (const run of ["-exec", "-execdir", "-ok"]) {
    assertBlocked([`find . ${run} gh api -X PUT repos/octo/shop/pulls/{}/merge \\;`, `find . ${run} sh -c 'gh api -X PUT repos/octo/shop/pulls/{}/merge' \\;`, `find /tmp/x ${run} env A=1 gh api -X PUT repos/octo/shop/pulls/{}/update-branch \\;`], /merges|autoPush is false|git push/, git);
  }
});

test("gh-follows-git-settings: the verb of a gh command is found behind options and words that the shell fills in", () => {
  assertBlocked(["gh pr $X merge 3", 'gh pr "${ARGS[@]}" merge 3', "gh pr -t list merge 3", "gh pr -t -R merge 3", "gh pr -t list -sd merge 3", "gh pr $VERB 3", "gh $GROUP merge 3"], PERSON_MERGES, ALL_ON);
  assertBlocked(["gh repo $X delete octo/shop", "gh $GROUP delete octo/shop", 'gh repo edit octo/shop "${ARGS[@]}"', "gh repo edit octo/shop $OPTS", "gh repo edit octo/shop {--visibility,public}", 'gh repo edit octo/shop "$FLAG" public', 'gh repo edit octo/shop "$ARGS[@]"'], /a person/, ALL_ON);
  // The word api, or a command written out of a list.
  for (const git of [OFF, ALL_ON]) {
    assertBlocked(["gh $A -X PUT repos/octo/shop/pulls/3/merge", 'gh "$A" -X PUT "$BASE/pulls/3/merge"', "gh -X PUT $A repos/octo/shop/pulls/3/merge", "gh a$X -XPUT repos/octo/shop/pulls/3/merge", 'gh $A repos/octo/shop/pulls/3/merge "$ARGS[@]"', graphql("mergePullRequest").replace("api", "$A")], PERSON_MERGES, git);
    assertBlocked(['gh "$A" -X DELETE repos/octo/shop/branches/main/protection', 'gh "$A" -X DELETE orgs/octo/rulesets/1'], PROTECTION, git);
    assertBlocked(["gh pr {merge,3}", "gh {pr,merge,3}", "gh repo {delete,octo/shop}", "gh -R octo/shop pr {merge,3}", "gh {api,-XPUT,repos/octo/shop/pulls/3/merge}", "gh p{r,x} merge"], /write the command out/, git);
  }
  // The repository after -R is no verb, but after another option -R may be its value.
  assertPasses(['gh pr -R "$REPO" view 3', 'gh pr --repo "$REPO" list', 'gh issue -R "$REPO" list', 'gh -R "$REPO" pr checks 3'], OFF);
  assertBlocked(['gh pr -R "$REPO" merge 3', "gh pr -R $REPO merge 3", 'gh pr "$T" -R merge 3', "gh pr --title --repo merge 3"], PERSON_MERGES, ALL_ON);
  assertBlocked(["gh repo edit octo/shop --add-topic {a,b}", "gh repo edit --description $D"], /double quotes around each variable/, ON);
  // The answer says what to change when it is only the name of the command that cannot be read.
  assertBlocked(["gh pr -R $REPO view 3", "gh pr $X", "gh $COMMAND", 'gh "${ARGS[@]}"', "gh $(echo pr merge 3)", "echo pr merge 3 | xargs gh"], /write its name out right after gh/, ALL_ON);
  assertBlocked(["gh issue develop 3 --list=false", "gh issue develop 3 -l=false"], PUSH_OFF, OFF);
  assertPasses(['gh "$GROUP" view 3',"gh $GROUP comment 3 --body fix/merge", "gh $A repos/octo/shop/pulls", "gh pr comment 3 --body '{a,b}'", "gh pr edit 3 --add-label {a,b}"], OFF);
  assertPasses(["gh pr list --search merge", "gh pr view $N", 'gh pr comment 3 --body "$TEXT"', "gh $GROUP list", "xargs gh pr view < list", "gh pr checks 3 --watch", "gh pr -R octo/shop view 3", "gh issue list --label create", "gh repo edit octo/shop --description 'a {b,c} shop'", 'gh repo edit "$REPO" --description "$D"', "gh repo edit $REPO --add-topic shop"], OFF);
});

test("gh-follows-git-settings: merging and changing a protection rule are refused in every form", () => {
  assertBlocked([
    ...PLACES.flatMap((at) => [`gh api -X PUT ${at("pulls/3/merge")}`, `gh api ${at("merges")} -f base=main -f head=x`]), ...WAYS.map((way) => `gh api repos/octo/shop/pulls/3/merge ${way}`),
    "gh api -H 'X-HTTP-Method-Override: PUT' repos/octo/shop/pulls/3/merge", "gh api -X PUT repos/octo/shop/issues/../pulls/3/merge", "gh api -X PUT repos/octo/shop/pulls/3/merge/.", 'gh api -X PUT "$BASE/pulls/3/merge" -f query=x',
    ...HIDDEN.map((header) => `gh api -X PUT repos/octo/shop/pulls/3/merge ${header}`), ...["$?", "$#", "$@", "$1", "$!"].map((number) => `gh api -X PUT repos/octo/shop/pulls/${number}/merge`), "gh api https://git.example.com/api/graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'",
    ...["mergePullRequest", "enablePullRequestAutoMerge", "enqueuePullRequest", "mergeBranch"].map((mutation) => graphql(mutation)), "gh pr merge 3", "gh pr --repo octo/shop merge 3", "gh pr -Rocto/shop merge 3",
  ], PERSON_MERGES, ALL_ON);
  assertBlocked([
    ...PLACES.flatMap((at) => [`gh api -X PUT ${at("branches/main/protection")} --input body.json`, `gh api -X DELETE ${at("rulesets/1")}`]), ...WAYS.map((way) => `gh api repos/octo/shop/branches/main/protection ${way}`),
    "gh api -X DELETE repos/octo/shop/branches/main/protection/required_status_checks", "gh api orgs/octo/rulesets --input body.json",
    ...HIDDEN.map((header) => `gh api -X DELETE repos/octo/shop/branches/main/protection ${header}`),
    ...["createBranchProtectionRule", "updateBranchProtectionRule", "deleteBranchProtectionRule", "createRepositoryRuleset", "updateRepositoryRuleset", "deleteRepositoryRuleset"].map((mutation) => graphql(mutation)),
  ], PROTECTION, ALL_ON);
});

test("gh-follows-git-settings: a write to an address that is wholly in a variable is known by its fields", () => {
  assertBlocked(['gh api -X PUT "$URL" -f message=m -f content=YQ==', 'gh api -X PATCH "$URL" -f sha=1', 'gh api "$URL" -f title=t -f head=x -f base=main', 'gh api -X PUT "$URL" -f merge_method=squash'], /push|merges/, ALL_ON);
  assertBlocked([`Q='mutation { mergePullRequest(input: {}) { clientMutationId } }'; gh api graphql -f query="$Q"`, `M='mutation { mergePullRequest(input: {}) { clientMutationId } }'; gh api graphql -f query="$M" -f o='$o: x'`], PERSON_MERGES, ALL_ON);
  assertPasses(['gh api "$URL"', 'gh api "$URL" -f body=thanks', 'gh api -X PATCH "$URL" -f body=thanks', 'gh api "repos/$REPO/issues" --input body.json'], OFF);
});

test("words-do-not-decide: a comment on a line of a pull request passes, a review of it does not", () => {
  assertPasses([
    "gh api repos/octo/shop/pulls/3/comments -f body=thanks -f commit_id=1 -f path=a.md -F line=1", "gh api repos/octo/shop/pulls/3/comments/9/replies -f body=done", "gh api -X PATCH repos/octo/shop/pulls/comments/9 -f body=done",
    'gh api "repos/$REPO/pulls/$N/comments/$ID/replies" -f body=done',
  ], OFF);
  assertPasses(['gh api "repos/$REPO/issues/$N/reactions" -f content=eyes', 'gh api "repos/$REPO/issues/comments/$ID/reactions" -f content=eyes', 'gh api "repos/$REPO/pulls/comments/$ID/reactions" -f content=eyes'], OFF);
  assertBlocked(["gh api repos/octo/shop/pulls/3/reviews -f event=APPROVE", "gh api -X PATCH repos/octo/shop/pulls/3 -f state=closed", "gh api -X DELETE repos/octo/shop/pulls/3/requested_reviewers -f 'reviewers[]=octo'"], PUSH_OFF, OFF);
});

test("words-do-not-decide: shell code in a comment is text, and so is the name of a mutation", () => {
  const texts = ["use \"$@\" here", "$* and ${ARGS[@]}", "{a,b} or {1..3}", "`gh api -X PUT x`", "$OPTS"];
  const comments = texts.flatMap((text) => ["issues/3/comments", "pulls/3/comments/9/replies"].map((place) => `gh api repos/octo/shop/${place} -f body='${text}'`));
  for (const git of [OFF, ON]) {
    assertPasses([...comments, "gh api repos/octo/shop/pulls/3/comments -f body='quote \"$@\" here' -f path=a.sh -F line=1", 'gh api repos/octo/shop/issues/3/comments -f body="costs \\$@"', `gh api repos/octo/shop/issues --jq '.[] | "$*"'`], git);
    assertPasses(["gh api graphql -f query='mutation($b: String!) { addComment(input: {subjectId: \"1\", body: $b}) { clientMutationId } }' -f b='see createPullRequest and updateRef'"], git);
  }
  // The same text that the shell does fill in is no text.
  assertBlocked(['gh api repos/octo/shop/issues/3/comments -f body="use $@"', "gh api repos/octo/shop/issues/3/comments -f body='$@' -f x=$@"], /fills in/, ON);
});

test("words-do-not-decide: a word in a text or a field changes nothing, and reading with fields is reading", () => {
  assertPasses([
    ...["see /merge now", "in /contents or git/refs", "the /rulesets page", "mergePullRequest", "see refs/pmx-auto/x in git/refs", "a graphql refs/pmx-auto note", "createCommitOnBranch"].map((text) => `gh api repos/octo/shop/issues/3/comments -f body='${text}'`),
    "gh api -X GET repos/octo/shop/pulls -f state=open", "gh api --method GET repos/octo/shop/contents/a.md -f ref=main", "gh api repos/octo/shop/pulls/3/merge", "gh api repos/octo/shop/rulesets --jq '.[] -field'",
    "grep -rn updateRef src; gh api graphql -f query='query($o: String!) { repository(owner: $o, name: \"x\") { id } }' -f o=x", "gh pr toString", "gh constructor name",
  ], OFF);
});

test("person-only-repository: giving a repository away and making a gh alias stay with a person", () => {
  assertBlocked(HIDDEN.map((header) => `gh api -X DELETE repos/octo/shop ${header}`), /a person/, ON);
  assertBlocked([...PLACES.map((at) => `gh api ${at("transfer")} -f new_owner=acme`), "gh api -X POST repos/octo/shop/transfer --input body.json"], /a person/, ON);
  assertBlocked(["createRepository", "cloneTemplateRepository", "deleteRepository"].flatMap((mutation) => ["graphql", '"$API/graphql"', '"$URL"', "https://api.github.com/graphql"].map((at) => graphql(mutation).replace("api graphql", `api ${at}`))), /a person/, ON);
  assertBlocked(["gh alias set mk 'repo create'", "gh alias set --shell x 'gh pr merge 1'", "gh alias import aliases.yml"], /alias/, ON);
  assertPasses(["gh alias list", "gh repo fork octo/shop", "gh repo rename store", "gh repo archive octo/shop --yes", "gh issue create --title 'gh alias set'"], ON);
});

// ---------- scripts/pmx-auto check ----------

async function checked(state, lang = "en") {
  const { readiness, readinessText } = await import("../lib/auto/main.mjs");
  const { TEXT } = await import("../lib/auto/text.mjs");
  const dir = tempDir("github-tools-check-");
  spawnSync("git", ["init", "-q", "-b", "main"], { cwd: dir });
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ docsLanguage: lang }));
  fakeGithub(state);
  const items = readiness(dir, { platform: "linux" });
  const of = (key) => items.find((i) => i.name === TEXT[lang].check[key][0]);
  return { login: of("login"), workflow: of("workflow"), text: readinessText(items, lang) };
}

test("check-reads-the-account-in-use: an expired login that is not in use does not stop autonomous work", async () => {
  const { login, workflow } = await checked({ otherAccount: true });
  assert.deepEqual([login.ok, workflow.ok], [true, true]);
});

test("check-reads-the-account-in-use: no login names the command, and no answer shows what GitHub said", async () => {
  const out = await checked({ loggedOut: true });
  assert.equal(out.login.ok, false);
  assert.match(out.login.fix, /gh auth login/);
  for (const lang of LANGS) {
    const { login } = await checked({ silent: "Bad gateway" }, lang);
    assert.equal(login.ok, false, lang);
    assert.match(login.fix, /Bad gateway/, lang);
    assert.doesNotMatch(login.fix, /gh auth login/, lang);
  }
});

test("check-reads-the-account-in-use: a missing permission is ✗, one the token does not tell is ? with why", async () => {
  assert.equal((await checked({ scopes: "'gist', 'repo'" })).workflow.ok, false);
  const said = new Set();
  for (const lang of LANGS) {
    const { login, workflow, text } = await checked({ scopes: null }, lang);
    assert.equal(login.ok, true, lang);
    assert.deepEqual([workflow.ok, workflow.who], [null, "unchecked"], lang);
    assert.ok(text.includes(`? ${workflow.name} → ${workflow.fix}`), text);
    said.add(workflow.fix);
  }
  assert.equal(said.size, LANGS.length, "in each language");
});

// ---------- scripts/pmx-init ----------

test("one-way-to-github: --github makes nothing, for a person too, and names the command that does it", () => {
  const hub = fakeGithub();
  const dir = tempDir("github-tools-init-");
  const answers = path.join(dir, "answers.json");
  cpSync(path.join(repo, "scripts", "test", "fixtures", "pmx-init", "default.answers.json"), answers);
  const init = (...args) => spawnSync(path.join(repo, "scripts", "pmx-init"), args, { encoding: "utf8" });
  const r = init("--answers", answers, "--out", path.join(dir, "shop"), "--github", "octo/shop", "--yes");
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /scripts\/pmx-config github/);
  assert.equal(existsSync(path.join(dir, "shop")), false);
  assert.deepEqual(hub.calls(), []);
  const usage = init("--no-such-option");
  assert.match(usage.stderr, /usage:/);
  assert.doesNotMatch(usage.stderr, /--github/);
});

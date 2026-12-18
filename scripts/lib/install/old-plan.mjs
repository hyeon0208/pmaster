// pmx-update (T-035): the files and blocks an older release put in a project, asked of that release's own planner in a
// child process. This release's code planning the old tree gets a file wrong when a transform changed in between.
// The contract between releases is `update.mjs --dump-plan <file>`, JSON with a version; v1.0.0 (before pmx-update) has only
// planFiles for pmx-init projects. The caller decides which commits may run (plannedAt in update.mjs).
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const PLAN_VERSION = 1;

export const dumpText = ({ files, blocks }) => JSON.stringify({
  version: PLAN_VERSION, files: [...files].map(([rel, { data, mode }]) => ({ path: rel, mode, data: data.toString("base64") })), blocks,
});

const FIRST = `const [install, answers, project, out] = process.argv.slice(1);
const { readFileSync, writeFileSync } = await import("node:fs");
const { planFiles } = await import(install);
const { normalize } = await import(answers);
const { answers: a, errors } = normalize(JSON.parse(readFileSync(project + "/pmx-init.answers.json", "utf8")));
if (errors.length) throw new Error(errors.join("; "));
writeFileSync(out, JSON.stringify({ version: 1, blocks: {}, files: [...planFiles(a)].map(([path, { data, mode }]) => ({ path, mode, data: data.toString("base64") })) }));`;

const inside = (rel) => typeof rel === "string" && rel !== "" && !path.isAbsolute(rel) && path.posix.normalize(rel) === rel && rel.split("/")[0] !== "..";

// { files: Map(path -> { data, mode }), blocks } or null: no planner there, it failed, or it speaks another version.
export function ownPlan(tree, project) {
  const lib = path.join(tree, "scripts", "lib", "install");
  const url = (f) => pathToFileURL(path.join(lib, f)).href;
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-update-plan-"));
  const out = path.join(dir, "plan.json");
  try {
    let engine = "";
    try { engine = readFileSync(path.join(lib, "update.mjs"), "utf8"); } catch {}
    const adopted = Boolean(JSON.parse(readFileSync(path.join(project, "pmx-init.answers.json"), "utf8")).adopt);
    if (!engine.includes("--dump-plan") && adopted) return null; // the first adopt plans only a project it is not in yet
    const args = engine.includes("--dump-plan") ? [path.join(lib, "update.mjs"), "--dump-plan", out, "--project", project]
      : ["--input-type=module", "-e", FIRST, url("install.mjs"), url("answers.mjs"), project, out];
    // Only what node and git need: the old code gets no tokens from the environment.
    const env = Object.fromEntries(["PATH", "HOME", "TMPDIR", "SystemRoot"].filter((k) => process.env[k]).map((k) => [k, process.env[k]]));
    const r = spawnSync(process.execPath, args, { cwd: tree, env, encoding: "utf8", timeout: 60000 });
    if (r.status !== 0) return null;
    const plan = JSON.parse(readFileSync(out, "utf8"));
    if (plan.version !== PLAN_VERSION || !Array.isArray(plan.files) || !plan.files.every((f) => inside(f.path))) return null;
    return { files: new Map(plan.files.map((f) => [f.path, { data: Buffer.from(f.data, "base64"), mode: f.mode }])), blocks: plan.blocks ?? {} };
  } catch {
    return null;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

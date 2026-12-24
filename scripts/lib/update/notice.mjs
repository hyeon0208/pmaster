// pmx-update (T-018): release tags and the one-line session-start notice. Loaded by the SessionStart hook
// (skills-hook.mjs), so it uses node built-ins only and never throws to its caller.
// The notice needs the project's record (.pmaster/installed.json, written by pmx-init, adopt and pmx-update); pmaster
// itself has none, so it never looks. The newest tag is asked of the record's source at most once a day
// (`git ls-remote` to the official repository only, 3 s, no password prompt) and kept in .pmaster/state/update-check.json.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const OFFICIAL_SOURCE = "https://github.com/hyeon0208/pmaster.git";
export const RECORD = ".pmaster/installed.json";
// Written before each hash of the record: a bare hash after the name scripts/check-secrets is a secret to gitleaks
// (docs/adr/0029).
export const HASH_PREFIX = "sha256:";
export const CHECK = ".pmaster/state/update-check.json";
const DAY = 24 * 60 * 60 * 1000;

// "v1.2.3" -> [1, 2, 3]; null for anything else. v0.x tags belong to the old template and are not releases.
export function parseVersion(tag) {
  const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(String(tag ?? ""));
  if (!m) return null;
  const v = m.slice(1).map(Number);
  return v[0] >= 1 ? v : null;
}

export function compareVersions(a, b) {
  const x = parseVersion(a), y = parseVersion(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

// Release tags, oldest first.
export const releases = (tags) => [...new Set(tags)].filter(parseVersion).sort(compareVersions);
export const newer = (latest, current) => Boolean(parseVersion(latest)) && (!parseVersion(current) || compareVersions(latest, current) > 0);

// Git options that let only the given source's kind of transport run.
export function transport(source) {
  if (/^https:\/\//.test(source)) return ["-c", "protocol.allow=never", "-c", "protocol.https.allow=always"];
  if (path.isAbsolute(source)) return ["-c", "protocol.allow=never", "-c", "protocol.file.allow=always"];
  return null;
}
export const gitEnv = (env = process.env) => ({ ...env, GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "echo", SSH_ASKPASS: "echo" });

// An https source as it may be written down: no user name, password or token, no query or fragment, lower-case host,
// no trailing slash. Any spelling of the official repository (with or without .git, other case) is OFFICIAL_SOURCE.
// null for anything that is not an https URL.
export function recordedSource(url) {
  let u;
  try { u = new URL(String(url ?? "")); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const p = u.pathname.replace(/\/+$/, "");
  const official = new URL(OFFICIAL_SOURCE);
  const bare = (x) => x.toLowerCase().replace(/\.git$/, "");
  if (u.hostname.toLowerCase() === official.hostname && !u.port && bare(p) === bare(official.pathname)) return OFFICIAL_SOURCE;
  return `https://${u.host.toLowerCase()}${p}`;
}

// The project's record with bare hashes, whichever form it was written in (bare ones up to v2.0.0).
export function readRecord(root) {
  try {
    const record = JSON.parse(readFileSync(path.join(root, RECORD), "utf8"));
    for (const hashes of [record.files, record.blocks]) {
      for (const name in hashes) if (String(hashes[name]).startsWith(HASH_PREFIX)) hashes[name] = hashes[name].slice(HASH_PREFIX.length);
    }
    return record;
  } catch { return null; }
}

// The newest release tag at source, or null (offline, timeout, not https).
export function latestRemote(source, timeout = 3000) {
  if (source !== OFFICIAL_SOURCE) return null; // a changed record must not make the session start contact another host
  const r = spawnSync("git", [...transport(source), "ls-remote", "--tags", "--refs", source], { encoding: "utf8", timeout, killSignal: "SIGKILL", env: gitEnv() });
  if (r.status !== 0) return null;
  return releases(r.stdout.split("\n").map((l) => l.split("refs/tags/")[1]).filter(Boolean)).at(-1) ?? null;
}

const TEXT = {
  ko: (latest, current) => `pmaster ${latest}이 나왔습니다(이 프로젝트 ${current ?? "버전 모름"}). 가져오려면 /pmx-update`,
  en: (latest, current) => `pmaster ${latest} is out (this project: ${current ?? "unknown version"}). To bring it in: /pmx-update`,
  zh: (latest, current) => `pmaster ${latest} 已发布（本项目：${current ?? "版本未知"}）。要更新请运行 /pmx-update`,
};

// One line when a newer release exists, else null. `lookup` is injectable for tests; `now` too.
export function updateNotice(root, { now = Date.now(), lookup = latestRemote } = {}) {
  try {
    const record = readRecord(root);
    if (!record) return null;
    const source = recordedSource(record.source) ?? OFFICIAL_SOURCE;
    const file = path.join(root, CHECK);
    let cache = null;
    try { cache = JSON.parse(readFileSync(file, "utf8")); } catch {}
    if (!(cache && cache.source === source && now - cache.checkedAt < DAY && now >= cache.checkedAt)) {
      cache = { checkedAt: now, source, latest: lookup(source) };
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, `${JSON.stringify(cache)}\n`);
    }
    if (!cache.latest || !newer(cache.latest, record.version)) return null;
    let lang = "en";
    try { lang = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")).docsLanguage; } catch {}
    return (TEXT[lang] ?? TEXT.en)(cache.latest, record.version);
  } catch {
    return null;
  }
}

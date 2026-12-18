// pmx-update (T-035): is a release tag signed by a key this project already trusts? Run by the launcher (run.mjs) that is
// already in the project, before any code of the new release runs. The keys are the installed release's own list,
// allowed_signers next to this file (ssh public keys, git's gpg.ssh.allowedSignersFile format). No key in it: nothing to
// check against, and the caller says so. Anything that cannot be checked is "bad", never "none".
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

export const SIGNERS = path.join(import.meta.dirname, "allowed_signers");

// { status: "none" | "good" | "bad", commit, why }. commit: what the checked tag points at, to check out instead of its name.
export function checkTag(src, tag, signers = SIGNERS) {
  const git = (...args) => spawnSync("git", args, { cwd: src, encoding: "utf8" });
  const ref = `refs/tags/${tag}`;
  const commit = git("rev-parse", "--verify", "--quiet", `${ref}^{commit}`).stdout.trim();
  let list = "";
  try {
    list = readFileSync(signers, "utf8");
  } catch (e) {
    if (e.code !== "ENOENT") return { status: "bad", commit, why: `the key list cannot be read (${e.code})` };
  }
  if (!list.split("\n").some((l) => l.trim() && !l.trim().startsWith("#"))) return { status: "none", commit };
  // ssh signatures only, judged by the list alone: an OpenPGP or X.509 signature would be judged by the person's own
  // keyring, and their gpg.ssh.program could be any program.
  const v = git("-c", "gpg.program=false", "-c", "gpg.x509.program=false", "-c", "gpg.ssh.program=ssh-keygen", "-c", `gpg.ssh.allowedSignersFile=${signers}`, "verify-tag", ref);
  if (v.status !== 0) return { status: "bad", commit, why: (v.stderr || v.error?.message || "").trim().split("\n").at(-1) || "git verify-tag failed" };
  // The name inside the signed tag: an older signed tag put up under a newer name is not this release.
  const named = /^tag (.+)$/m.exec(git("cat-file", "tag", ref).stdout.split("\n\n")[0])?.[1];
  if (named !== tag) return { status: "bad", commit, why: `the signed tag is ${named}, not ${tag}` };
  return { status: "good", commit };
}

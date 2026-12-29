// Copies the files that a list names (relative paths, NUL between them) from one folder to another, a link as a link. The
// red check runs it through sh (run.mjs), so a copy that hangs is cut and one that runs when verify is stopped ends with it.
// Exit 20: this user may not read some files. The list then names only those, and all others are there.
import { constants, readFileSync, writeFileSync } from "node:fs";
import { copyFile, lstat, mkdir, readlink, symlink } from "node:fs/promises";
import path from "node:path";

const { LIST, FROM, TO } = process.env;
const files = readFileSync(LIST, "utf8").split("\0").values();
const unread = [];

async function bring(file) {
  const from = path.join(FROM, file);
  const to = path.join(TO, file);
  if (await lstat(to).catch(() => null)) return;
  await mkdir(path.dirname(to), { recursive: true });
  try {
    if ((await lstat(from)).isSymbolicLink()) await symlink(await readlink(from), to);
    else await copyFile(from, to, constants.COPYFILE_FICLONE);
  } catch (e) {
    if (e.code !== "EACCES" && e.code !== "EPERM") throw e;
    unread.push(file);
  }
}

// Eight at a time: 30,000 small files took 2.8 s, one after another 8.6 s.
await Promise.all(Array.from({ length: 8 }, async () => {
  for (const file of files) await bring(file);
})).catch((e) => {
  console.error(e.message); // the red check gives this as the reason, without the stack
  process.exit(1);
});
if (unread.length) {
  writeFileSync(LIST, unread.join("\0"));
  process.exitCode = 20;
}

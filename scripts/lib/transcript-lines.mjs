// The lines of a Claude Code transcript, read in pieces: a transcript can be hundreds of MB. Its readers: docs-guard.mjs
// (which docs were read) and auto/words.mjs (what a person typed).
import { readSync } from "node:fs";

export const CHUNK = 4 * 1024 * 1024;

// From byte pos on. needles(): a run of lines that holds none of them is skipped without being decoded.
export function* linesOf(fd, needles, pos) {
  const buf = Buffer.alloc(CHUNK);
  let carry = []; // pieces of a line not finished yet
  const lines = function* (bytes) {
    if (bytes.length && needles().some((n) => bytes.includes(n))) yield* bytes.toString("utf8").split("\n");
  };
  for (let n; (n = readSync(fd, buf, 0, CHUNK, pos)) > 0; pos += n) {
    const piece = buf.subarray(0, n);
    const nl = piece.lastIndexOf(10);
    if (nl === -1) {
      carry.push(Buffer.from(piece));
      continue;
    }
    const whole = Buffer.concat([...carry, piece.subarray(0, nl + 1)]);
    carry = [Buffer.from(piece.subarray(nl + 1))];
    yield* lines(whole);
  }
  yield* lines(Buffer.concat(carry));
}

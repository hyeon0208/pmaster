// Input of verify-signature.test.mjs, written to a temp folder with FAILING replaced and run there by `node --test`.
// Before the failing test come passing tests whose name ("assertions") or output holds an error word, a skipped test and
// a group, as in scripts/test.
import { describe, test } from "node:test";
test("a change that keeps or adds assertions passes", () => {});
test("a denied call is reported", () => { console.log("Error: expected noise"); });
test("cannot run here", { skip: true }, () => {});
describe("error cases", () => { test("FAILING", () => { throw new Error("boom"); }); });

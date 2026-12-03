import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const script = path.join(import.meta.dirname, "..", "dev-up");
const dbName = (env) => {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-devup-"));
  if (env !== undefined) writeFileSync(path.join(dir, ".env.example"), env);
  return spawnSync("bash", [script, "--root", dir, "--db-name"], { encoding: "utf8" }).stdout.trim();
};

test("dev-up takes the database name from .env.example", () => {
  assert.equal(dbName("A=1\nDATABASE_URL=jdbc:postgresql://localhost:5432/my_shop\n"), "my_shop");
});

test("dev-up falls back to app", () => {
  assert.equal(dbName(undefined), "app");
  assert.equal(dbName("A=1\n"), "app");
});

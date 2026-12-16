// Validates workflow.config.json (or the given path) against workflow.schema.json. Old git keys fail with how to move
// to the "git" block; notes (mode differs from its values) never fail.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { configNotes, migrationHelp } from "./lib/git-config.mjs";
import { validate } from "./lib/json-schema.mjs";
import { parseRange } from "./lib/review/lineup.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const configPath = process.argv[2] ?? join(root, "workflow.config.json");
const schema = JSON.parse(readFileSync(join(root, "workflow.schema.json"), "utf8"));

let config;
try {
  config = JSON.parse(readFileSync(configPath, "utf8"));
} catch (e) {
  console.error(`${configPath}: ${e.message}`);
  process.exit(1);
}

const migration = migrationHelp(config);
for (const line of migration) console.error(`${configPath}: ${line}`);
const errors = validate(schema, config);
// JSON Schema cannot compare min with max; the code that reads the range can.
if (config.review?.reviewers !== undefined && !errors.length) {
  try {
    parseRange(config.review.reviewers);
  } catch (e) {
    errors.push({ path: "review.reviewers", message: e.message });
  }
}
if (errors.length || migration.length) {
  for (const e of errors) console.error(`${configPath}: ${e.path || "(root)"} ${e.message}`);
  process.exit(1);
}
for (const note of configNotes(config)) console.log(`${configPath}: ${note}`);
console.log(`${configPath}: ok`);

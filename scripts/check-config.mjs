// Validates workflow.config.json (or the given path) against workflow.schema.json. Old git keys fail with how to move
// to the "git" block; notes (mode differs from its values) never fail.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import { configNotes, migrationHelp } from "./lib/git-config.mjs";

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
// Editor-only keywords (VS Code shows them on hover and in completion lists).
const ajv = new Ajv2020({ allErrors: true });
ajv.addVocabulary(["markdownDescription", "markdownEnumDescriptions"]);
const validate = ajv.compile(schema);
if (!validate(config) || migration.length) {
  for (const err of validate.errors ?? []) {
    const key = err.params.additionalProperty ?? err.instancePath.slice(1);
    console.error(`${configPath}: ${key || "(root)"} ${err.message}`);
  }
  process.exit(1);
}
for (const note of configNotes(config)) console.log(`${configPath}: ${note}`);
console.log(`${configPath}: ok`);

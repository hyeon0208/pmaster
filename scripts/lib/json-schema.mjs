// A small JSON Schema checker for workflow.schema.json, so pmaster's checks need no outside package (adopt-root-package).
// It knows only the keywords below; a schema with any other keyword throws, so a new keyword is never skipped silently.
// validate(schema, value) -> [{ path, message }], empty when the value is valid. Paths are like ajv's ("git/mergeInto").
const ANNOTATIONS = new Set(["$schema", "$id", "title", "description", "default", "markdownDescription", "markdownEnumDescriptions"]);
const CHECKED = new Set(["type", "enum", "required", "additionalProperties", "properties", "items", "minItems", "minimum", "maximum", "pattern", "minLength", "oneOf"]);

const typeOf = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v);
const isType = (v, t) => (t === "number" ? typeof v === "number" : t === "integer" ? Number.isInteger(v) : typeOf(v) === t);
const join = (p, k) => (p ? `${p}/${k}` : String(k));

// Every keyword of the whole schema, also in branches the value does not reach.
function supported(schema, at) {
  for (const k of Object.keys(schema)) {
    if (!ANNOTATIONS.has(k) && !CHECKED.has(k)) throw new Error(`json-schema: keyword ${k} is not supported (at ${at || "(root)"}); add it to scripts/lib/json-schema.mjs`);
  }
  for (const [k, s] of Object.entries(schema.properties ?? {})) supported(s, join(at, k));
  if (schema.items) supported(schema.items, join(at, "items"));
  if (typeof schema.additionalProperties === "object") supported(schema.additionalProperties, join(at, "*"));
  (schema.oneOf ?? []).forEach((s, i) => supported(s, join(at, `oneOf/${i}`)));
}

export function validate(schema, value, at = "") {
  if (at === "") supported(schema, "");
  const errors = [];
  const err = (path, message) => errors.push({ path, message });
  if (schema.type !== undefined) {
    const types = [].concat(schema.type);
    if (!types.some((t) => isType(value, t))) { err(at, `must be ${types.join(",")}`); return errors; }
  }
  if (schema.enum && !schema.enum.some((e) => JSON.stringify(e) === JSON.stringify(value))) err(at, "must be equal to one of the allowed values");
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) err(at, `must be >= ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) err(at, `must be <= ${schema.maximum}`);
  }
  if (typeof value === "string") {
    if (schema.minLength !== undefined && [...value].length < schema.minLength) err(at, `must NOT have fewer than ${schema.minLength} characters`);
    if (schema.pattern !== undefined && !new RegExp(schema.pattern, "u").test(value)) err(at, `must match pattern "${schema.pattern}"`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) err(at, `must NOT have fewer than ${schema.minItems} items`);
    if (schema.items) value.forEach((v, i) => errors.push(...validate(schema.items, v, join(at, i))));
  }
  if (typeOf(value) === "object") {
    for (const r of schema.required ?? []) if (!Object.hasOwn(value, r)) err(join(at, r), `must have required property '${r}'`);
    const props = schema.properties ?? {};
    for (const [k, v] of Object.entries(value)) {
      if (Object.hasOwn(props, k)) errors.push(...validate(props[k], v, join(at, k)));
      else if (schema.additionalProperties === false) err(join(at, k), "must NOT have additional properties");
      else if (typeof schema.additionalProperties === "object") errors.push(...validate(schema.additionalProperties, v, join(at, k)));
    }
  }
  if (schema.oneOf) {
    const passing = schema.oneOf.filter((s) => validate(s, value, at).length === 0).length;
    if (passing !== 1) err(at, "must match exactly one schema in oneOf");
  }
  return errors;
}

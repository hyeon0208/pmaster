// A port held by another server is an environment problem (INCONCLUSIVE), not a red result.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isToolError } from "../lib/verify/run.mjs";
import "./temp-dir.mjs";

test("Playwright's port-in-use error is a tool problem; an assertion failure is not", () => {
  const busy = "Error: http://localhost:5173 is already used, make sure that nothing is running on the port/url or set reuseExistingServer:true in config.webServer.";
  assert.equal(isToolError(1, busy), true);
  assert.equal(isToolError(1, "expect(received).toContain(expected)"), false);
});

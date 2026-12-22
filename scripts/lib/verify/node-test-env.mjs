// Loaded with --import from the NODE_OPTIONS verify gives a command that runs node --test (run.mjs testReportOptions).
// In a test file's process, and in a runner that runs the tests in its own process (--test-isolation=none), it puts
// NODE_OPTIONS back to what it was before verify, so the processes those tests start (a nested node --test with its own
// reporter, a nested verify) neither get verify's reporter nor add to its report. Elsewhere (npm, build tools) it does
// nothing.
try {
  const env = process.env;
  const before = env.PMX_VERIFY_NODE_OPTIONS;
  const testing = env.NODE_TEST_CONTEXT || process.execArgv.some((a) => a === "--test" || a.startsWith("--test="));
  if (before !== undefined && testing) {
    if (before) env.NODE_OPTIONS = before;
    else delete env.NODE_OPTIONS;
    delete env.PMX_VERIFY_NODE_OPTIONS;
  }
} catch {}

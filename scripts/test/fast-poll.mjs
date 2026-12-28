// Import this before the runner (scripts/lib/auto/main.mjs reads it once): it asks its fake gh every 20 ms, not every 15 s.
process.env.PMX_AUTO_POLL_MS ??= "20";

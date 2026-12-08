# React·Vite Stack Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

- Baseline: React 19.2, Vite 8.2 (checked 2026-12-01, source https://react.dev/versions, https://vite.dev/releases)

This folder is the reference for the React, Vite and TypeScript frontend. `scripts/verify` compares the versions declared in `frontend/package.json` (react, vite) with the baseline above, down to major.minor. When you raise a version, check that the guides below still hold for it, then update the baseline line.

Layers: `app -> pages -> features -> platform -> shared`. There is one sub-guide per layer.

Comments say only why (an outside constraint, the reason for a bug workaround). Do not write comments that describe what the code does (review rule). Lint blocks TODO and FIXME.

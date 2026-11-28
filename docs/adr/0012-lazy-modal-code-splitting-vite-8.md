# ADR 0012: Lazy-Load Feature Modals and Split Vendor Chunks in Vite 8

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`vite.config.ts`](../../vite.config.ts)
- **Related Source:** [`src/App.tsx`](../../src/App.tsx)

---

## Context

Bundling 20+ rich modals, Three.js, Firebase, and D3 into a single entry bundle degrades Time-to-Interactive on mobile and desktop browsers.

---

## Decision

Wrap non-critical feature modals with `React.lazy` + `Suspense` and configure deterministic vendor chunks (`vendor-three`, `vendor-react`, `vendor-firebase`, `vendor-d3`, `vendor-icons`) in `vite.config.ts`.

---

## Consequences

Fast initial viewport render (`dist/assets/` cleanly partitioned) with on-demand modal loading.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)

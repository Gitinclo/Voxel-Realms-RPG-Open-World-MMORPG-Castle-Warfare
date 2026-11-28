# ADR 0016: Enforce Cross-Platform Lockfile Integrity for npm and Bun

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`scripts/regenerate-lockfile.mjs`](../../scripts/regenerate-lockfile.mjs)
- **Related Source:** [`package.json`](../../package.json)

---

## Context

Regenerating `package-lock.json` on a single OS often drops Linux musl/glibc optional native binaries (`lightningcss`, `@typescript/native-preview`), breaking Alpine Docker CI builds.

---

## Decision

Require `npm run lockfile:regenerate` and gate every validation run with `npm run lockfile:verify` to guarantee all required platform optional binaries remain pinned.

---

## Consequences

Zero surprise Docker/CI install failures across macOS, Linux glibc, and Alpine musl containers.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)

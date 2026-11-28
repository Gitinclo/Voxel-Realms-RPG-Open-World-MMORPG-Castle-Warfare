# ADR 0014: Validate Firestore Security Rules via ESLint and Automated Rule Tests

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`firestore.rules`](../../firestore.rules)
- **Related Source:** [`src/lib/firestore.ts`](../../src/lib/firestore.ts)

---

## Context

Client-accessible Firestore collections can expose PII or allow privilege escalation if role/ownership checks regress.

---

## Decision

Codify strict ownership, field-immutability, and RBAC guards in `firestore.rules`, lint with `eslint firestore.rules`, and verify invariants in `firestore.rules.test.ts`.

---

## Consequences

Prevents accidental wildcard writes or self-promoted admin flags prior to deployment.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)

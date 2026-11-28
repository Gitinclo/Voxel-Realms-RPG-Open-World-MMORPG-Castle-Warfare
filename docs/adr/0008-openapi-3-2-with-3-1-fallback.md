# ADR 0008: Author Primary HTTP Contract in OpenAPI 3.2.0 with Automated 3.1.0 Downlevel Copy

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`docs/openapi.yaml`](../../docs/openapi.yaml)
- **Related Source:** [`src/server/openapiContract.ts`](../../src/server/openapiContract.ts)

---

## Context

OpenAPI 3.2.0 adds native hierarchical tags, `$self`, server `name`, response `summary`, and `dataValue`/`serializedValue` examples, while legacy validators still expect 3.1.0.

---

## Decision

Maintain `docs/openapi.yaml` (`3.2.0`) alongside `docs/openapi.3.1.yaml` (`3.1.0`) and assert 100% bidirectional Express parity in `src/server/openapiContract.test.ts`.

---

## Consequences

Zero documentation drift on CI while keeping downstream 3.1 code generators fully compatible.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)

# HTTP Operation: `getReadyz`

- **Method & Path:** `GET /readyz`
- **Tags:** `operations`
- **Security Schemes:** `Public / Unauthenticated` (or inherited root security)
- **Documented Status Codes:** `200`, `503`
- **Route Handler:** [`src/server/routes/healthRoutes.ts`](../../../src/server/routes/healthRoutes.ts)
- **Primary Contract:** [`docs/openapi.yaml`](../../openapi.yaml) (`openapi: 3.2.0`)
- **Downlevel Fallback:** [`docs/openapi.3.1.yaml`](../../openapi.3.1.yaml) (`openapi: 3.1.0`)
- **Last Updated:** `2026-11-28`

---

## Summary

Readiness probe (storage writable, 20Hz tick health, WS capacity)

---

## Contract & Integration Verification

This endpoint is verified bidirectionally against Express 5 runtime mounts on every test run:

```bash
npx tsx --test src/server/openapiContract.test.ts src/server/serverIntegration.test.ts
```

- **Express Parity:** Guaranteed mounted in [`src/server/routes/healthRoutes.ts`](../../../src/server/routes/healthRoutes.ts) and registered via [`src/server/createApp.ts`](../../../src/server/createApp.ts).
- **Security Posture:** Enforced through [`src/server/securityHeaders.ts`](../../../src/server/securityHeaders.ts) and session/bearer verification helpers.

---

[Back to API Operations Index](./README.md) | [Documentation Root](../../README.md)

# HTTP Operation: `getOnlineRealmStatus`

- **Method & Path:** `GET /api/online/status`
- **Tags:** `realm`
- **Security Schemes:** `in`
- **Documented Status Codes:** `200`
- **Route Handler:** [`src/server/routes/onlineRoutes.ts`](../../../src/server/routes/onlineRoutes.ts)
- **Primary Contract:** [`docs/openapi.yaml`](../../openapi.yaml) (`openapi: 3.2.0`)
- **Downlevel Fallback:** [`docs/openapi.3.1.yaml`](../../openapi.3.1.yaml) (`openapi: 3.1.0`)
- **Last Updated:** `2026-11-28`

---

## Summary

Read-only realm status, active sector state, and redacted commander roster

---

## Contract & Integration Verification

This endpoint is verified bidirectionally against Express 5 runtime mounts on every test run:

```bash
npx tsx --test src/server/openapiContract.test.ts src/server/serverIntegration.test.ts
```

- **Express Parity:** Guaranteed mounted in [`src/server/routes/onlineRoutes.ts`](../../../src/server/routes/onlineRoutes.ts) and registered via [`src/server/createApp.ts`](../../../src/server/createApp.ts).
- **Security Posture:** Enforced through [`src/server/securityHeaders.ts`](../../../src/server/securityHeaders.ts) and session/bearer verification helpers.

---

[Back to API Operations Index](./README.md) | [Documentation Root](../../README.md)

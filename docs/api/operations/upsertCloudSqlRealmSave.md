# HTTP Operation: `upsertCloudSqlRealmSave`

- **Method & Path:** `PUT /api/db/save`
- **Tags:** `persistence`
- **Security Schemes:** `FirebaseBearer`
- **Documented Status Codes:** `200`, `413`, `503`
- **Route Handler:** [`src/server/routes/dbRoutes.ts`](../../../src/server/routes/dbRoutes.ts)
- **Primary Contract:** [`docs/openapi.yaml`](../../openapi.yaml) (`openapi: 3.2.0`)
- **Downlevel Fallback:** [`docs/openapi.3.1.yaml`](../../openapi.3.1.yaml) (`openapi: 3.1.0`)
- **Last Updated:** `2026-11-28`

---

## Summary

Persist sanitized realm snapshot (<=256 KB) to PostgreSQL

---

## Contract & Integration Verification

This endpoint is verified bidirectionally against Express 5 runtime mounts on every test run:

```bash
npx tsx --test src/server/openapiContract.test.ts src/server/serverIntegration.test.ts
```

- **Express Parity:** Guaranteed mounted in [`src/server/routes/dbRoutes.ts`](../../../src/server/routes/dbRoutes.ts) and registered via [`src/server/createApp.ts`](../../../src/server/createApp.ts).
- **Security Posture:** Enforced through [`src/server/securityHeaders.ts`](../../../src/server/securityHeaders.ts) and session/bearer verification helpers.

---

[Back to API Operations Index](./README.md) | [Documentation Root](../../README.md)

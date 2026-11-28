# HTTP Operation: `logoutSession`

- **Method & Path:** `POST /api/auth/logout`
- **Tags:** `auth`
- **Security Schemes:** `Public / Unauthenticated` (or inherited root security)
- **Documented Status Codes:** `200`
- **Route Handler:** [`src/server/routes/authRoutes.ts`](../../../src/server/routes/authRoutes.ts)
- **Primary Contract:** [`docs/openapi.yaml`](../../openapi.yaml) (`openapi: 3.2.0`)
- **Downlevel Fallback:** [`docs/openapi.3.1.yaml`](../../openapi.3.1.yaml) (`openapi: 3.1.0`)
- **Last Updated:** `2026-11-28`

---

## Summary

Clear server session cookie, revoke session ID, and record audit log entry

---

## Contract & Integration Verification

This endpoint is verified bidirectionally against Express 5 runtime mounts on every test run:

```bash
npx tsx --test src/server/openapiContract.test.ts src/server/serverIntegration.test.ts
```

- **Express Parity:** Guaranteed mounted in [`src/server/routes/authRoutes.ts`](../../../src/server/routes/authRoutes.ts) and registered via [`src/server/createApp.ts`](../../../src/server/createApp.ts).
- **Security Posture:** Enforced through [`src/server/securityHeaders.ts`](../../../src/server/securityHeaders.ts) and session/bearer verification helpers.

---

[Back to API Operations Index](./README.md) | [Documentation Root](../../README.md)

# HTTP Operation: `resolveRealmSupportTicket`

- **Method & Path:** `POST /api/admin/tickets/resolve`
- **Tags:** `admin-rbac`
- **Security Schemes:** `SessionCookie`
- **Documented Status Codes:** `200`, `400`, `403`
- **Route Handler:** [`src/server/routes/adminRoutes.ts`](../../../src/server/routes/adminRoutes.ts)
- **Primary Contract:** [`docs/openapi.yaml`](../../openapi.yaml) (`openapi: 3.2.0`)
- **Downlevel Fallback:** [`docs/openapi.3.1.yaml`](../../openapi.3.1.yaml) (`openapi: 3.1.0`)
- **Last Updated:** `2026-11-28`

---

## Summary

Transition support ticket status to investigating or resolved (staff permission required)

---

## Contract & Integration Verification

This endpoint is verified bidirectionally against Express 5 runtime mounts on every test run:

```bash
npx tsx --test src/server/openapiContract.test.ts src/server/serverIntegration.test.ts
```

- **Express Parity:** Guaranteed mounted in [`src/server/routes/adminRoutes.ts`](../../../src/server/routes/adminRoutes.ts) and registered via [`src/server/createApp.ts`](../../../src/server/createApp.ts).
- **Security Posture:** Enforced through [`src/server/securityHeaders.ts`](../../../src/server/securityHeaders.ts) and session/bearer verification helpers.

---

[Back to API Operations Index](./README.md) | [Documentation Root](../../README.md)

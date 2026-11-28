# Runbook: Prometheus /metrics Scrape & Alert Triage

- **Default Severity:** `SEV-3`
- **Primary Subsystem:** [`src/server/routes/healthRoutes.ts`](../../src/server/routes/healthRoutes.ts)
- **Related Top-Level Guides:** [`runbooks.md`](../../runbooks.md), [`incident response.md`](../../incident%20response.md), [`rollback_procedures.md`](../../rollback_procedures.md)
- **Last Updated:** `2026-11-28`

---

## 1. Scope & Trigger Conditions

Verify `GET /metrics` exposition format, `ServiceMonitor` / `PodMonitor` selectors in `k8s/`, and alert routing thresholds for HTTP 5xx, WS disconnects, and tick lag.

---

## 2. Immediate Triage Commands

```bash
# 1. Check live health, readiness, and operational gates
curl -sf http://localhost:3000/healthz
curl -sf http://localhost:3000/readyz
curl -sf http://localhost:3000/api/ops/readiness

# 2. Verify repository invariants and contract integrity
npm run validate
```

---

## 3. Mitigation & Recovery Steps

1. Confirm blast radius across `/metrics` counters and active `/ws/siege` sector connections.
2. Isolate the faulty subsystem or roll back the offending deployment revision per [`rollback_procedures.md`](../../rollback_procedures.md).
3. Verify data consistency across Cloud SQL PostgreSQL (`src/db/schema.ts`) and SHA-256 ledger chains (`src/game/economyLedger.ts`).
4. Capture timeline evidence using [`postmortem_template.md`](../../postmortem_template.md) for blameless review.

---

[Back to SRE Runbooks Index](./README.md) | [Documentation Root](../README.md)

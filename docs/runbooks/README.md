# Operational & SRE Runbooks Catalog

**Runbook Count:** `14` | **Last Updated:** `2026-11-28`

Complements cluster rollout playbooks in [`../../runbooks/`](../../runbooks/) with subsystem-specific incident response procedures.

| Runbook                                                                                        | Severity | Primary Subsystem                          |
| :--------------------------------------------------------------------------------------------- | :------: | :----------------------------------------- |
| [`Cloud SQL PostgreSQL Failover & Connection Recovery`](./cloud-sql-failover.md)               | `SEV-1`  | `src/db/index.ts`                          |
| [`Redis Session Revocation Outage Triage`](./redis-revocation-outage.md)                       | `SEV-2`  | `src/server/coordinationStore.ts`          |
| [`WebSocket /ws/siege 20Hz Tick Saturation`](./websocket-siege-saturation.md)                  | `SEV-2`  | `src/server/wsGateway.ts`                  |
| [`Economy Ledger SHA-256 Hash-Chain Verification Alert`](./economy-ledger-hash-mismatch.md)    | `SEV-1`  | `src/game/economyLedger.ts`                |
| [`Anti-Cheat Violation Burst Investigation`](./anti-cheat-burst-investigation.md)              | `SEV-2`  | `src/game/antiCheat.ts`                    |
| [`Firestore Security Rules Validation & Deployment`](./firestore-rules-deployment.md)          | `SEV-3`  | `firestore.rules`                          |
| [`Zero-Downtime HMAC Session Secret Rotation`](./hmac-secret-rotation.md)                      | `SEV-2`  | `src/game/serverAuth.ts`                   |
| [`DSAR Export & Multi-Store DSR Erasure Verification`](./dsr-erasure-audit-recovery.md)        | `SEV-2`  | `src/server/routes/privacyRoutes.ts`       |
| [`Client 256x256 Voxel Chunk Streaming Memory Pressure`](./chunk-streaming-memory-pressure.md) | `SEV-3`  | `src/components/ChunkGridDebugOverlay.tsx` |
| [`WebGL Context Loss & Renderer Recovery Triage`](./webgl-context-loss-triage.md)              | `SEV-3`  | `src/components/GameCanvas.tsx`            |
| [`GKE Canary Deployment Rollback Execution`](./canary-rollback-execution.md)                   | `SEV-1`  | `k8s/README.md`                            |
| [`Prometheus /metrics Scrape & Alert Triage`](./prometheus-metrics-alert-triage.md)            | `SEV-3`  | `src/server/routes/healthRoutes.ts`        |
| [`Atomic Disk State (.bak) Checksum Restore Procedure`](./atomic-disk-backup-restore.md)       | `SEV-2`  | `src/game/serverPersistence.ts`            |
| [`4-Hour k6 & Artillery Soak Test Regression Triage`](./k6-soak-regression-triage.md)          | `SEV-3`  | `loadtest/k6-soak.js`                      |

---

[Back to Documentation Root](../README.md)

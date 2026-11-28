# Guide: 256x256 Voxel Chunk Streaming & Debug Overlay Guide

- **Primary Implementation:** [`src/components/ChunkGridDebugOverlay.tsx`](../../src/components/ChunkGridDebugOverlay.tsx)
- **Companion File:** [`src/App.tsx`](../../src/App.tsx)
- **Last Updated:** `2026-11-28`

---

## Overview

Documents open-world chunk streaming progress (`streamedChunkCount` vs total map size) and the toggleable Admin Console 256x256 cached-sector overlay (`streamedChunkKeysRef`).

---

## Key Architecture & Invariants

1. **Deterministic Core:** All rules and calculations live in pure TypeScript modules under `src/game/` with zero DOM dependencies.
2. **Authoritative Boundaries:** Any progression, currency, or moderation mutation is validated server-side via `src/server/routes/*` and recorded with idempotency keys.
3. **Continuous Verification:** Covered by `npm run validate` (type-check, rules lint, formatting, unit/contract/integration tests, and production bundle build).

---

## Related References

- [Module Reference Hub](../modules/README.md)
- [HTTP API Operations Catalog](../api/operations/README.md)
- [Architecture Decision Records](../adr/README.md)
- [Documentation Root](../README.md)

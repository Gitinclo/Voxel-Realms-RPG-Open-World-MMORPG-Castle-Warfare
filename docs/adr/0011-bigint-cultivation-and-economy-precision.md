# ADR 0011: Use Arbitrary-Precision BigInt Wire Strings for Cultivation and Treasury Math

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/game/cultivationMath.ts`](../../src/game/cultivationMath.ts)
- **Related Source:** [`src/game/math.ts`](../../src/game/math.ts)

---

## Context

Xianxia cultivation realms and late-game MMORPG treasuries exceed IEEE-754 `Number.MAX_SAFE_INTEGER` (`9e15`), causing silent rounding exploits.

---

## Decision

Represent high-scale power, Qi, garrison troops, and currency balances as native `BigInt` internally and decimal string wire fields (`*Wire`) across JSON/SQL boundaries.

---

## Consequences

Eliminates floating-point drift across astronomical cultivation tiers; requires strict parser validation at every HTTP boundary.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)

# Module Reference: `adminModeration.ts`

- **Source File:** [`src/game/adminModeration.ts`](../../../src/game/adminModeration.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `721`
- **Exported Symbols:** `25`
- **Last Updated:** `2026-11-28`

---

## Overview

Resolves UI permission flags from an email string against a moderation roster. SECURITY BOUNDARY NOTICE: When invoked in the browser (`trustBoundary = 'UNTRUSTED_CLIENT_PREVIEW'`), this result is strictly for local UI previews / offline single-player sandbox controls and MUST NOT be treated as authoritative security en

---

## Exported API Surface

| Symbol                         | Kind        | Defined At |
| :----------------------------- | :---------- | :--------- |
| `PRIMARY_ADMIN_EMAIL`          | `const`     | Line 6     |
| `ADMIN_MODERATION_STORAGE_KEY` | `const`     | Line 7     |
| `StaffRole`                    | `type`      | Line 9     |
| `SanctionStatus`               | `type`      | Line 11    |
| `ModerationActionType`         | `type`      | Line 13    |
| `ContactCategory`              | `type`      | Line 24    |
| `SecurityTrustBoundary`        | `type`      | Line 27    |
| `AdminPermissions`             | `interface` | Line 29    |
| `AccountPrivilegeProfile`      | `interface` | Line 41    |
| `ServerSessionInfo`            | `interface` | Line 54    |
| `SecurityAuditEntry`           | `interface` | Line 67    |
| `ModeratedPlayerRecord`        | `interface` | Line 88    |
| `ContactChannelInfo`           | `interface` | Line 102   |
| `SupportTicket`                | `interface` | Line 112   |
| `OFFICIAL_CONTACT_DIRECTORY`   | `const`     | Line 127   |
| `INITIAL_MODERATED_PLAYERS`    | `const`     | Line 180   |
| `INITIAL_SUPPORT_TICKETS`      | `const`     | Line 248   |
| `normalizeAccountEmail`        | `function`  | Line 291   |
| `isPrimaryAdminAccount`        | `function`  | Line 295   |
| `getPermissionsForRole`        | `function`  | Line 299   |
| `verifyAccountPrivileges`      | `function`  | Line 375   |
| `applyModerationAction`        | `function`  | Line 436   |
| `createContactTicket`          | `function`  | Line 588   |
| `resolveContactTicket`         | `function`  | Line 647   |
| `buildMailtoHref`              | `function`  | Line 708   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/adminModeration.test.ts`](../../../src/game/adminModeration.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/adminModeration.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)

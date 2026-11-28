# Module Reference: `gmail.ts`

- **Source File:** [`src/lib/gmail.ts`](../../../src/lib/gmail.ts)
- **Architectural Layer:** Platform Integration Library (`src/lib/`)
- **Lines of Code:** `308`
- **Exported Symbols:** `19`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `gmail.ts` module within the **Platform Integration Library (`src/lib/`)** layer of Voxel Realms RPG (React hooks, Firebase/Firestore/API clients, OAuth helpers, and core TypeScript domain models).

---

## Exported API Surface

| Symbol                        | Kind        | Defined At |
| :---------------------------- | :---------- | :--------- |
| `BASIC_IDENTITY_SCOPES`       | `const`     | Line 8     |
| `GMAIL_SCOPES`                | `const`     | Line 10    |
| `SCOPES`                      | `const`     | Line 27    |
| `GmailLabel`                  | `interface` | Line 29    |
| `GmailMessageSummary`         | `interface` | Line 35    |
| `GmailApiError`               | `class`     | Line 48    |
| `decodeBase64UrlUtf8`         | `function`  | Line 82    |
| `encodeBase64UrlUtf8`         | `function`  | Line 94    |
| `stripHtmlTags`               | `function`  | Line 103   |
| `extractPlainTextFromPayload` | `function`  | Line 112   |
| `listGmailLabels`             | `function`  | Line 185   |
| `listGmailMessages`           | `function`  | Line 190   |
| `sanitizeHeaderValue`         | `function`  | Line 237   |
| `buildMimeRaw`                | `function`  | Line 241   |
| `sendGmailMessage`            | `function`  | Line 256   |
| `createGmailDraft`            | `function`  | Line 267   |
| `modifyGmailMessageLabels`    | `function`  | Line 278   |
| `trashGmailMessage`           | `function`  | Line 292   |
| `createGmailLabel`            | `function`  | Line 298   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/lib/gmail.test.ts`](../../../src/lib/gmail.test.ts)
- **Run Targeted Test:** `npx tsx --test src/lib/gmail.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)

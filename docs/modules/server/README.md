# Backend Server, Routes & Database Modules (`src/server/`, `src/db/`)

**Module Count:** `22` | **Last Updated:** `2026-11-28`

Authoritative Express 5 HTTP route handlers, RFC 6455 20Hz `/ws/siege` WebSocket gateway, HMAC session revocation stores, OpenAPI/AsyncAPI contract validators, and Cloud SQL PostgreSQL Drizzle repositories.

| Source Path                                                                | Layer                                              |  LOC  | Exports |
| :------------------------------------------------------------------------- | :------------------------------------------------- | :---: | :-----: |
| [`src/server/coordinationStore.ts`](./server-coordinationStore.md)         | Authoritative Backend (`src/server/`)              | `158` |   `5`   |
| [`src/server/createApp.ts`](./server-createApp.md)                         | Authoritative Backend (`src/server/`)              | `484` |   `4`   |
| [`src/server/economyService.ts`](./server-economyService.md)               | Authoritative Backend (`src/server/`)              | `148` |   `3`   |
| [`src/server/openapiContract.ts`](./server-openapiContract.md)             | Authoritative Backend (`src/server/`)              | `279` |   `6`   |
| [`src/server/protocolStackContract.ts`](./server-protocolStackContract.md) | Authoritative Backend (`src/server/`)              | `137` |   `6`   |
| [`src/server/securityHeaders.ts`](./server-securityHeaders.md)             | Authoritative Backend (`src/server/`)              | `137` |   `5`   |
| [`src/server/storeFactory.ts`](./server-storeFactory.md)                   | Authoritative Backend (`src/server/`)              | `63`  |   `2`   |
| [`src/server/types.ts`](./server-types.md)                                 | Authoritative Backend (`src/server/`)              | `116` |   `5`   |
| [`src/server/wsFrames.ts`](./server-wsFrames.md)                           | Authoritative Backend (`src/server/`)              | `36`  |   `3`   |
| [`src/server/wsGateway.ts`](./server-wsGateway.md)                         | Authoritative Backend (`src/server/`)              | `493` |   `2`   |
| [`src/server/routes/adminRoutes.ts`](./route-adminRoutes.md)               | Express 5 HTTP Route Module (`src/server/routes/`) | `262` |   `1`   |
| [`src/server/routes/authRoutes.ts`](./route-authRoutes.md)                 | Express 5 HTTP Route Module (`src/server/routes/`) | `240` |   `1`   |
| [`src/server/routes/dbRoutes.ts`](./route-dbRoutes.md)                     | Express 5 HTTP Route Module (`src/server/routes/`) | `317` |   `1`   |
| [`src/server/routes/economyRoutes.ts`](./route-economyRoutes.md)           | Express 5 HTTP Route Module (`src/server/routes/`) | `425` |   `1`   |
| [`src/server/routes/healthRoutes.ts`](./route-healthRoutes.md)             | Express 5 HTTP Route Module (`src/server/routes/`) | `181` |   `1`   |
| [`src/server/routes/onlineRoutes.ts`](./route-onlineRoutes.md)             | Express 5 HTTP Route Module (`src/server/routes/`) | `270` |   `1`   |
| [`src/server/routes/privacyRoutes.ts`](./route-privacyRoutes.md)           | Express 5 HTTP Route Module (`src/server/routes/`) | `122` |   `1`   |
| [`src/db/drizzle.config.ts`](./db-drizzle.config.md)                       | Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)     | `43`  |   `1`   |
| [`src/db/economyRepository.ts`](./db-economyRepository.md)                 | Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)     | `282` |   `8`   |
| [`src/db/index.ts`](./db-index.md)                                         | Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)     | `51`  |   `4`   |
| [`src/db/schema.ts`](./db-schema.md)                                       | Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)     | `162` |  `13`   |
| [`src/db/users.ts`](./db-users.md)                                         | Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)     | `258` |   `9`   |

---

[Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)

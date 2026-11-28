# HTTP API Operations Catalog (OpenAPI 3.2.0)

**Live Operations Count:** `34` | **Last Updated:** `2026-11-28`

Every live Express 5 HTTP endpoint defined in [`docs/openapi.yaml`](../../openapi.yaml) and [`docs/openapi.3.1.yaml`](../../openapi.3.1.yaml).

| Operation ID                                                              |  Method  | Path                                  | Tags                  | Status Codes        |
| :------------------------------------------------------------------------ | :------: | :------------------------------------ | :-------------------- | :------------------ |
| [`getHealthz`](./getHealthz.md)                                           |  `GET`   | `/healthz`                            | `operations`          | `200`, `503`        |
| [`getApiHealth`](./getApiHealth.md)                                       |  `GET`   | `/api/health`                         | `operations`          | `200`, `503`        |
| [`getReadyz`](./getReadyz.md)                                             |  `GET`   | `/readyz`                             | `operations`          | `200`, `503`        |
| [`getPrometheusMetrics`](./getPrometheusMetrics.md)                       |  `GET`   | `/metrics`                            | `operations`          | `200`               |
| [`getOpsReadiness`](./getOpsReadiness.md)                                 |  `GET`   | `/api/ops/readiness`                  | `operations`          | `200`               |
| [`getAuthSession`](./getAuthSession.md)                                   |  `GET`   | `/api/auth/session`                   | `auth`                | `200`               |
| [`createPlayerSession`](./createPlayerSession.md)                         |  `POST`  | `/api/auth/player-session`            | `auth`                | `200`               |
| [`exchangeFirebaseToken`](./exchangeFirebaseToken.md)                     |  `POST`  | `/api/auth/firebase-exchange`         | `auth`                | `200`, `401`        |
| [`loginAdminOperator`](./loginAdminOperator.md)                           |  `POST`  | `/api/auth/admin-login`               | `auth`                | `200`, `401`, `429` |
| [`logoutSession`](./logoutSession.md)                                     |  `POST`  | `/api/auth/logout`                    | `auth`                | `200`               |
| [`getOnlineRealmStatus`](./getOnlineRealmStatus.md)                       |  `GET`   | `/api/online/status`                  | `realm`               | `200`               |
| [`syncCommanderProfile`](./syncCommanderProfile.md)                       |  `POST`  | `/api/online/sync`                    | `realm`               | `200`, `401`        |
| [`submitSiegeCommand`](./submitSiegeCommand.md)                           |  `POST`  | `/api/online/siege/cmd`               | `realm`               | `200`, `400`, `429` |
| [`getEconomyBalance`](./getEconomyBalance.md)                             |  `GET`   | `/api/online/economy/balance`         | `economy-ledger`      | `200`, `503`        |
| [`executeEconomyTransaction`](./executeEconomyTransaction.md)             |  `POST`  | `/api/online/economy/transact`        | `economy-ledger`      | `200`, `403`, `503` |
| [`claimGameplayEconomyEvent`](./claimGameplayEconomyEvent.md)             |  `POST`  | `/api/online/economy/events`          | `economy-ledger`      | `200`, `403`, `429` |
| [`claimGameplayEconomyActionAlias`](./claimGameplayEconomyActionAlias.md) |  `POST`  | `/api/online/economy/claim-action`    | `economy-ledger`      | `200`, `403`, `429` |
| [`upgradeCommanderCastle`](./upgradeCommanderCastle.md)                   |  `POST`  | `/api/online/economy/castle-upgrade`  | `economy-progression` | `200`, `403`        |
| [`purchaseCommanderTroops`](./purchaseCommanderTroops.md)                 |  `POST`  | `/api/online/economy/purchase-troops` | `economy-progression` | `200`, `403`        |
| [`executeCommodityMarketTrade`](./executeCommodityMarketTrade.md)         |  `POST`  | `/api/online/economy/market-trade`    | `economy-marketplace` | `200`, `403`        |
| [`exportAccountDsar`](./exportAccountDsar.md)                             |  `GET`   | `/api/online/account/export`          | `privacy`             | `200`               |
| [`eraseAccountDsr`](./eraseAccountDsr.md)                                 | `DELETE` | `/api/online/account`                 | `privacy`             | `200`               |
| [`getAdminConsoleState`](./getAdminConsoleState.md)                       |  `GET`   | `/api/admin/state`                    | `admin-rbac`          | `200`, `403`        |
| [`executeAdminModerationAction`](./executeAdminModerationAction.md)       |  `POST`  | `/api/admin/moderation`               | `admin-rbac`          | `200`, `400`, `403` |
| [`createRealmSupportTicket`](./createRealmSupportTicket.md)               |  `POST`  | `/api/admin/tickets`                  | `admin-rbac`          | `200`, `400`        |
| [`resolveRealmSupportTicket`](./resolveRealmSupportTicket.md)             |  `POST`  | `/api/admin/tickets/resolve`          | `admin-rbac`          | `200`, `400`, `403` |
| [`publishAdminDecree`](./publishAdminDecree.md)                           |  `POST`  | `/api/admin/decree`                   | `admin-rbac`          | `200`, `400`, `403` |
| [`setSpeciesRebirthApproval`](./setSpeciesRebirthApproval.md)             |  `POST`  | `/api/admin/species-rebirth`          | `admin-rbac`          | `200`, `403`        |
| [`getCloudSqlProfile`](./getCloudSqlProfile.md)                           |  `GET`   | `/api/db/profile`                     | `persistence`         | `200`, `503`        |
| [`upsertCloudSqlProfile`](./upsertCloudSqlProfile.md)                     |  `PUT`   | `/api/db/profile`                     | `persistence`         | `200`, `503`        |
| [`getCloudSqlRealmSave`](./getCloudSqlRealmSave.md)                       |  `GET`   | `/api/db/save`                        | `persistence`         | `200`, `503`        |
| [`upsertCloudSqlRealmSave`](./upsertCloudSqlRealmSave.md)                 |  `PUT`   | `/api/db/save`                        | `persistence`         | `200`, `413`, `503` |
| [`listCloudSqlTickets`](./listCloudSqlTickets.md)                         |  `GET`   | `/api/db/tickets`                     | `persistence`         | `200`, `503`        |
| [`createCloudSqlTicket`](./createCloudSqlTicket.md)                       |  `POST`  | `/api/db/tickets`                     | `persistence`         | `201`, `400`, `503` |

---

[Back to Documentation Root](../../README.md)

# Voxel Realms RPG — Canonical Documentation Map

> **Purpose:** Fast navigation guide separating canonical engineering, security, legal, and operational documents from the broader game-design & lore specification archive kept at the repository root for backward-compatible link integrity (`README.md`, `release.yml`, and `.github/` templates).

## 1. Canonical Engineering & API Contracts

| Document                                   | Scope                                                                                 |
| :----------------------------------------- | :------------------------------------------------------------------------------------ |
| [`../README.md`](../README.md)             | Project overview, setup, and full documentation index                                 |
| [`../AGENTS.md`](../AGENTS.md)             | OpenAPI 3.2 contract rules & live 45-operation HTTP route map                         |
| [`../ARCHITECTURE.md`](../ARCHITECTURE.md) | Full-stack system architecture (React 19, Three.js, Express 5, PostgreSQL, Firestore) |
| [`../AUDIT_REPORT.md`](../AUDIT_REPORT.md) | Latest 8-pillar technical audit report & Phase A/B/C remediation status               |
| [`./openapi.yaml`](./openapi.yaml)         | Primary OpenAPI 3.2.0 HTTP API specification                                          |
| [`./openapi.3.1.yaml`](./openapi.3.1.yaml) | Downlevel OpenAPI 3.1.0 compatibility specification                                   |
| [`./asyncapi.yaml`](./asyncapi.yaml)       | AsyncAPI 3.0.0 WebSocket (`/ws/siege` 20Hz) protocol specification                    |
| [`../CHANGELOG.md`](../CHANGELOG.md)       | Versioned release history                                                             |

## 2. Deployment, Operations & Security

| Document                                                           | Scope                                                                      |
| :----------------------------------------------------------------- | :------------------------------------------------------------------------- |
| [`../DEPLOYMENT.md`](../DEPLOYMENT.md)                             | Docker, Kubernetes/Kustomize, Cloud SQL, and Redis deployment instructions |
| [`../SECURITY.md`](../SECURITY.md)                                 | Security policy, reporting instructions, and runtime hardening controls    |
| [`../k8s/README.md`](../k8s/README.md)                             | Kustomize base & staging/production overlay architecture                   |
| [`../runbooks/cluster-rollout.md`](../runbooks/cluster-rollout.md) | GKE staging/production rollout & rollback runbook                          |
| [`../runbooks/staging-soak.md`](../runbooks/staging-soak.md)       | 4-hour k6/Artillery soak verification runbook                              |
| [`../runbooks/release-cut.md`](../runbooks/release-cut.md)         | Signed tag & verifiable release artifact runbook                           |
| [`./release-evidence-template.md`](./release-evidence-template.md) | 24-gate pre-production release sign-off checklist                          |

## 3. Legal, Compliance & Governance

| Document                                                 | Scope                                           |
| :------------------------------------------------------- | :---------------------------------------------- |
| [`../LEGAL.md`](../LEGAL.md)                             | Canonical legal hub                             |
| [`../EULA.md`](../EULA.md)                               | End-User License Agreement                      |
| [`../TERMS.md`](../TERMS.md)                             | Terms of Service                                |
| [`../PRIVACY.md`](../PRIVACY.md)                         | Privacy Policy & DSAR export/erasure guarantees |
| [`../LICENSE.md`](../LICENSE.md)                         | Apache-2.0 source license                       |
| [`../CODE_OF_CONDUCT.md`](../CODE_OF_CONDUCT.md)         | Community & moderation standards                |
| [`../CONTRIBUTING.md`](../CONTRIBUTING.md)               | Contribution & PR verification guidelines       |
| [`../THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md) | Third-party notices and dependency attributions |

## 4. Game-Design & Worldbuilding Archive

The remaining root-level `.md` specifications (`LORE.md`, `COSMOLOGY.md`, `Four-Path Cultivation.md`, `kingdom-systems-design.md`, and the 170+ feature/lore/policy drafts) remain at their original root paths so all external citations, `README.md` indexes, `.github/` templates, and `androidDependencies.test.ts` assertions remain unbroken.

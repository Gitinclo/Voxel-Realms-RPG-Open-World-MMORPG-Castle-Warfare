/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function readText(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Kustomize base and staging/production overlays enforce Workload Identity, ExternalSecret, NetworkPolicies, Observability, and zero raw Secrets', () => {
  const baseKustomization = readText('k8s/base/kustomization.yaml');
  const baseConfig = readText('k8s/base/namespace-and-config.yaml');
  const baseSa = readText('k8s/base/service-account.yaml');
  const baseDeployment = readText('k8s/base/deployment.yaml');
  const baseIngress = readText('k8s/base/ingress-tls.yaml');
  const baseRedis = readText('k8s/base/redis.yaml');
  const baseExternalSecret = readText('k8s/base/external-secret.yaml');
  const baseNetworkPolicy = readText('k8s/base/networkpolicy.yaml');
  const baseServiceMonitor = readText('k8s/base/service-monitor.yaml');
  const basePodMonitor = readText('k8s/base/pod-monitor.yaml');

  // Standalone top-level copies stay in exact sync with k8s/base/*
  assert.equal(readText('k8s/external-secret.yaml'), baseExternalSecret);
  assert.equal(readText('k8s/networkpolicy.yaml'), baseNetworkPolicy);
  assert.equal(readText('k8s/service-monitor.yaml'), baseServiceMonitor);
  assert.equal(readText('k8s/pod-monitor.yaml'), basePodMonitor);

  // Kustomize base wiring
  assert.match(baseKustomization, /pvc\.yaml/);
  assert.match(baseKustomization, /external-secret\.yaml/);
  assert.match(baseKustomization, /networkpolicy\.yaml/);
  assert.match(baseKustomization, /service-monitor\.yaml/);
  assert.match(baseKustomization, /pod-monitor\.yaml/);

  // Zero raw Kubernetes Secrets or placeholder stringData committed
  assert.equal(/kind:\s*Secret\b/.test(baseConfig), false, 'Must not commit raw kind: Secret');
  assert.equal(/stringData:/.test(baseConfig), false, 'Must not commit Secret stringData');
  assert.equal(/AIza[0-9A-Za-z_-]{20,}/.test(baseConfig), false, 'Must not embed API keys');
  assert.match(baseConfig, /VOXEL_ECONOMY_BACKEND:\s*['"]postgres['"]/);
  assert.match(baseConfig, /VOXEL_ALLOW_PRODUCTION_GODMODE:\s*['"]false['"]/);
  assert.match(baseConfig, /pod-security\.kubernetes\.io\/enforce:\s*restricted/);

  // Workload Identity ServiceAccount & External Secrets Operator
  assert.match(baseSa, /iam\.gke\.io\/gcp-service-account:/);
  assert.match(baseExternalSecret, /kind:\s*SecretStore/);
  assert.match(baseExternalSecret, /kind:\s*ExternalSecret/);
  assert.match(baseExternalSecret, /VOXEL_SESSION_SECRET/);
  assert.match(baseExternalSecret, /REDIS_REST_URL/);
  assert.match(baseExternalSecret, /VOXEL_ENCRYPTION_KEY_RING/);
  assert.match(baseExternalSecret, /VOXEL_VIP_WEBHOOK_SECRET/);
  assert.match(baseExternalSecret, /VOXEL_METRICS_TOKEN/);

  // Deployment security, probes, PVC persistence (no emptyDir for /app/data), parameterized Cloud SQL connection name, PDB & HPA
  assert.match(baseDeployment, /type:\s*Recreate/);
  assert.match(baseDeployment, /claimName:\s*voxel-realms-data-pvc/);
  assert.equal(
    /name:\s*realm-data\s*\n\s*emptyDir:/.test(baseDeployment),
    false,
    'realm-data (/app/data) must mount a durable PVC, never ephemeral emptyDir'
  );
  assert.match(baseDeployment, /runAsNonRoot:\s*true/);
  assert.match(baseDeployment, /readOnlyRootFilesystem:\s*true/);
  assert.match(baseDeployment, /allowPrivilegeEscalation:\s*false/);
  assert.match(baseDeployment, /path:\s*\/healthz/);
  assert.match(baseDeployment, /path:\s*\/readyz/);
  assert.match(baseDeployment, /cloud-sql-proxy/);
  assert.match(baseDeployment, /configMapKeyRef:/);
  assert.equal(
    /dev-ivy-6v0ns:asia-southeast1:ai-studio-416287a7/.test(baseDeployment),
    false,
    'Cloud SQL connection name must be parameterized via environment overlays, not hardcoded in base deployment.yaml'
  );
  assert.match(baseDeployment, /kind:\s*PodDisruptionBudget/);
  assert.match(baseDeployment, /kind:\s*HorizontalPodAutoscaler/);

  // TLS Ingress WebSocket settings
  assert.match(baseIngress, /cert-manager\.io\/cluster-issuer:\s*['"]letsencrypt-prod['"]/);
  assert.match(baseIngress, /ssl-redirect:\s*['"]true['"]/);
  assert.match(baseIngress, /proxy-read-timeout:\s*['"]3600['"]/);
  assert.match(baseIngress, /websocket-services:\s*['"]voxel-realms-service['"]/);

  // Staging Redis has password auth, TLS, and HTTP REST coordination sidecar
  assert.match(baseRedis, /runAsNonRoot:\s*true/);
  assert.match(baseRedis, /--requirepass/);
  assert.match(baseRedis, /--tls-port 6379/);
  assert.match(baseRedis, /name:\s*redis-rest-gateway/);
  assert.match(baseRedis, /name:\s*voxel-redis-rest/);

  // Zero-trust NetworkPolicies & Prometheus Operator Observability
  assert.match(baseNetworkPolicy, /name:\s*default-deny-all/);
  assert.match(baseNetworkPolicy, /name:\s*allow-voxel-server-traffic/);
  assert.match(baseNetworkPolicy, /name:\s*allow-voxel-redis-ingress/);
  assert.match(baseServiceMonitor, /kind:\s*ServiceMonitor/);
  assert.match(baseServiceMonitor, /kind:\s*PrometheusRule/);
  assert.match(baseServiceMonitor, /Voxel20HzTickOverrunDetected/);
  assert.match(baseServiceMonitor, /type:\s*Bearer/);
  assert.match(baseServiceMonitor, /key:\s*VOXEL_METRICS_TOKEN/);
  assert.match(basePodMonitor, /kind:\s*PodMonitor/);
  assert.match(basePodMonitor, /type:\s*Bearer/);
  assert.match(basePodMonitor, /key:\s*VOXEL_METRICS_TOKEN/);

  // Environment overlays resolve placeholders and enforce HA in production
  const stagingConfig = readText('k8s/overlays/staging/patches/config-patch.yaml');
  const stagingIngress = readText('k8s/overlays/staging/patches/ingress-patch.yaml');
  const prodConfig = readText('k8s/overlays/production/patches/config-patch.yaml');
  const prodDeployment = readText('k8s/overlays/production/patches/deployment-patch.yaml');
  const prodRedisDelete = readText('k8s/overlays/production/patches/redis-delete-patch.yaml');

  assert.match(stagingConfig, /ai-studio-416287a7/);
  assert.equal(/example\.com/.test(stagingConfig), false);
  assert.equal(/example\.com/.test(stagingIngress), false);
  assert.equal(/example\.com/.test(prodConfig), false);
  assert.equal(
    /dev-ivy-6v0ns/.test(prodConfig),
    false,
    'Production config patch must not hardcode sandbox project dev-ivy-6v0ns'
  );
  assert.match(prodDeployment, /replicas:\s*1/);
  assert.match(prodDeployment, /minReplicas:\s*1/);
  assert.match(prodDeployment, /maxReplicas:\s*1/);
  assert.match(prodDeployment, /minAvailable:\s*0/);
  assert.match(prodRedisDelete, /\$patch:\s*delete/);
});

test('Hardened k6 and Artillery load/soak suites enforce 4h duration, true 20Hz long-lived WS, bounded tenants, safety guards, and JSON/JUnit reporting', () => {
  const k6Script = readText('loadtest/k6-soak.js');
  const artilleryYml = readText('loadtest/artillery-siege.yml');

  // k6 safeguards, bounded tenants, true 20Hz long-lived WS, drift/429/5xx SLOs, JSON+JUnit export
  assert.match(k6Script, /example\.com/);
  assert.match(k6Script, /Refusing to run load test against production-like hostname/);
  assert.match(k6Script, /TENANT_POOL_SIZE/);
  assert.match(k6Script, /WS_SEND_HZ/);
  assert.match(k6Script, /wsSiegeLongLivedFlow/);
  assert.match(k6Script, /opsReadinessFlow/);
  assert.match(k6Script, /http_req_failed.*rate<0\.001/);
  assert.match(k6Script, /http_req_duration.*p\(95\)<100/);
  assert.match(k6Script, /voxel_http_429_rate.*rate<0\.02/);
  assert.match(k6Script, /voxel_http_5xx_rate.*rate==0/);
  assert.match(k6Script, /voxel_ws_error_rate.*rate<0\.001/);
  assert.match(k6Script, /voxel_tick_overruns.*value==0/);
  assert.match(k6Script, /voxel_rss_drift_pct.*value<5/);
  assert.match(k6Script, /handleSummary/);
  assert.match(k6Script, /k6-junit\.xml/);
  assert.match(k6Script, /\/api\/online\/economy\/claim-action/);
  assert.match(k6Script, /\/ws\/siege/);
  assert.match(k6Script, /\/api\/auth\/logout/);

  // Artillery 4-hour total duration (300 + 12600 + 900 + 600 = 14400s), bounded tenants & SLOs
  assert.match(artilleryYml, /duration:\s*12600/);
  assert.match(artilleryYml, /soak-artillery-tenant-/);
  assert.match(artilleryYml, /http\.response_time\.p95:\s*100/);
  assert.match(artilleryYml, /http\.response_time\.p99:\s*250/);
  assert.match(artilleryYml, /http\.codes\.429:/);
  assert.match(artilleryYml, /http\.codes\.500:\s*0/);
  assert.match(artilleryYml, /http\.codes\.503:\s*0/);
  assert.match(artilleryYml, /\/api\/online\/account\/export/);
  assert.match(artilleryYml, /\/api\/ops\/readiness/);
});

test('CI/CD rollout, 4h soak, release-gate, and signed-release workflows enforce TLS, drift, SBOM, Trivy, provenance, and tag signature checks', () => {
  const deployStaging = readText('.github/workflows/deploy-staging.yml');
  const stagingSoak = readText('.github/workflows/staging-soak.yml');
  const releaseGates = readText('.github/workflows/release-gates.yml');
  const releaseYml = readText('.github/workflows/release.yml');
  const cdYml = readText('.github/workflows/cd.yml');

  assert.match(deployStaging, /kubectl apply -k k8s\/overlays\/staging/);
  assert.match(deployStaging, /openssl s_client/);
  assert.match(deployStaging, /upload-artifact/);

  assert.match(stagingSoak, /environment:\s*\n\s*name:\s*staging-soak/);
  assert.match(stagingSoak, /k6-summary\.json/);
  assert.match(stagingSoak, /artillery-report\.json/);
  assert.match(stagingSoak, /driftPct >= 5/);

  assert.match(releaseGates, /kustomize build k8s\/overlays\/staging/);
  assert.match(releaseGates, /kustomize build k8s\/overlays\/production/);
  assert.match(releaseGates, /trivy-action/);
  assert.match(releaseGates, /sbom-action/);
  assert.match(releaseGates, /npm run release:check/);
  assert.match(releaseGates, /npm run release:prep/);

  assert.match(releaseYml, /attestations:\s*write/);
  assert.match(releaseYml, /id-token:\s*write/);
  assert.match(releaseYml, /environment:\s*production-release/);
  assert.match(releaseYml, /workflow_dispatch:/);
  assert.match(releaseYml, /BEGIN \(PGP\|SSH\) SIGNATURE/);
  assert.match(releaseYml, /REQUIRE_SIGNED_TAGS/);
  assert.match(releaseYml, /STRICT_SIGNED="true"/);
  assert.match(releaseYml, /npm run release:check/);
  assert.match(releaseYml, /npm run release:prep/);
  assert.match(releaseYml, /npm run release:package/);
  assert.match(
    releaseYml,
    /VoxelRealmsRPG-\$\{\{ (?:github\.ref_name|steps\.tag_meta\.outputs\.tag) \}\}-WebGL\.zip/
  );
  assert.match(releaseYml, /softprops\/action-gh-release@v(?:[2-9]|[1-9]\d+)/);
  assert.match(releaseYml, /overwrite_files:\s*true/);
  assert.match(releaseYml, /upload-release-assets:\s*false/);
  assert.match(releaseYml, /RELEASE_NOTES_PLAYER\.md/);
  assert.match(releaseYml, /SBOM\.cdx\.json/);
  assert.match(releaseYml, /SBOM\.spdx\.json/);
  assert.match(releaseYml, /provenance\.json/);
  assert.match(releaseYml, /release-attestation\.json/);
  assert.match(releaseYml, /SHA256SUMS\.txt/);
  assert.match(releaseYml, /attest-build-provenance/);

  const pagesWebgl = readText('.github/workflows/pages-webgl.yml');
  assert.match(pagesWebgl, /actions\/configure-pages@v(?:[5-9]|[1-9]\d+)/);
  assert.match(pagesWebgl, /actions\/upload-pages-artifact@v(?:[3-9]|[1-9]\d+)/);
  assert.match(pagesWebgl, /actions\/deploy-pages@v(?:[5-9]|[1-9]\d+)/);
  assert.match(pagesWebgl, /VITE_BASE_PATH:/);

  assert.match(cdYml, /kustomize build k8s\/overlays\/staging/);
  assert.match(cdYml, /sha256sum -c/);
  assert.equal(/curl\b[^\n]*\|\s*bash\b/.test(cdYml), false, 'cd.yml must not pipe curl to bash');

  // Every `docker build --target <stage>` across .github/workflows/*.yml must exist in Dockerfile
  const dockerfile = readText('Dockerfile');
  const validStages = new Set(
    Array.from(dockerfile.matchAll(/^FROM\s+\S+\s+AS\s+([A-Za-z0-9_-]+)/gm), (m) => m[1])
  );
  assert.ok(validStages.has('runner'), 'Dockerfile must define runner stage');
  assert.ok(validStages.has('nginx-runner'), 'Dockerfile must define nginx-runner stage');

  const workflowDir = path.join(ROOT, '.github/workflows');
  for (const file of fs.readdirSync(workflowDir).filter((f) => f.endsWith('.yml'))) {
    const content = fs.readFileSync(path.join(workflowDir, file), 'utf8');
    for (const match of content.matchAll(/docker\s+build\b[^\n]*--target\s+([A-Za-z0-9_-]+)/g)) {
      const targetStage = match[1];
      assert.ok(
        validStages.has(targetStage),
        `${file} references nonexistent Dockerfile target stage "${targetStage}" (valid: ${Array.from(validStages).join(', ')})`
      );
    }
    if (/npm run verify:e2e/.test(content)) {
      assert.match(
        content,
        /@playwright\/cli/,
        `${file} invokes npm run verify:e2e but does not install @playwright/cli`
      );
    }
  }
});

test('Operational runbooks and 24-gate release evidence template exist with required verification steps', () => {
  const clusterRunbook = readText('runbooks/cluster-rollout.md');
  const certRunbook = readText('runbooks/certificate-troubleshooting.md');
  const soakRunbook = readText('runbooks/staging-soak.md');
  const releaseRunbook = readText('runbooks/release-cut.md');
  const evidenceTemplate = readText('docs/release-evidence-template.md');

  assert.match(clusterRunbook, /roles\/cloudsql\.client/);
  assert.match(clusterRunbook, /roles\/secretmanager\.secretAccessor/);
  assert.match(clusterRunbook, /kubectl rollout undo/);

  assert.match(certRunbook, /openssl s_client/);
  assert.match(certRunbook, /http01/i);

  assert.match(soakRunbook, /pg_stat_activity/);
  assert.match(soakRunbook, /< 5%/);

  assert.match(releaseRunbook, /git tag -s/);
  assert.match(releaseRunbook, /git verify-tag/);
  assert.match(releaseRunbook, /SHA256SUMS\.txt/);

  // Verify all 24 numbered release gates exist in template
  for (let gate = 1; gate <= 24; gate += 1) {
    assert.match(
      evidenceTemplate,
      new RegExp(`\\*\\*${gate}\\.`),
      `Expected release gate #${gate} in docs/release-evidence-template.md`
    );
  }
});

test('GitHub Actions workflows, CodeQL, Dependabot, and FUNDING enforce least-privilege permissions and current 2026 action versions', () => {
  const workflowDir = path.join(ROOT, '.github/workflows');
  const workflowFiles = fs.readdirSync(workflowDir).filter((f) => f.endsWith('.yml'));
  assert.ok(
    workflowFiles.length >= 15,
    `Expected >= 15 workflow files, found ${workflowFiles.length}`
  );

  for (const file of workflowFiles) {
    const content = fs.readFileSync(path.join(workflowDir, file), 'utf8');
    assert.match(
      content,
      /^permissions:\s*$/m,
      `${file} must declare explicit top-level least-privilege permissions:`
    );
    assert.equal(
      /actions\/(checkout|setup-node|upload-artifact)@v4\b/.test(content),
      false,
      `${file} must not use deprecated Node-20-era @v4 checkout/setup-node/upload-artifact actions`
    );
    assert.equal(
      /github\/codeql-action\/(init|analyze)@v3\b/.test(content),
      false,
      `${file} must use github/codeql-action/*@v4 rather than deprecated @v3`
    );
    assert.equal(
      /curl\b[^\n]*\|\s*(?:ba)?sh\b/.test(content),
      false,
      `${file} must not pipe curl directly into sh/bash; use pinned checksum-verified downloads`
    );
  }

  const codeql = readText('.github/workflows/codeql.yml');
  assert.match(codeql, /github\/codeql-action\/init@v4/);
  assert.match(codeql, /github\/codeql-action\/analyze@v4/);
  assert.match(codeql, /javascript-typescript/);
  assert.match(codeql, /\bactions\b/);

  const pagesWebgl = readText('.github/workflows/pages-webgl.yml');
  assert.match(pagesWebgl, /enablement:\s*true/);
  assert.match(pagesWebgl, /continue-on-error:\s*true/);
  assert.match(pagesWebgl, /needs\.build-webgl\.outputs\.pages_enabled\s*==\s*'true'/);

  const dependabot = readText('.github/dependabot.yml');
  assert.match(dependabot, /package-ecosystem:\s*['"]npm['"]/);
  assert.match(dependabot, /package-ecosystem:\s*['"]github-actions['"]/);
  assert.match(dependabot, /package-ecosystem:\s*['"]docker['"]/);

  const funding = readText('.github/FUNDING.yml');
  assert.match(funding, /https:\/\//);
  assert.equal(
    /mailto:/i.test(funding),
    false,
    '.github/FUNDING.yml custom links must use https://, not mailto:'
  );
});

function parseYamlDocs(yamlText: string): Array<{
  apiVersion: string | null;
  kind: string | null;
  name: string | null;
  namespace: string | null;
  isDeletePatch: boolean;
}> {
  const chunks = yamlText
    .split(/^---\s*$/m)
    .map((chunk) =>
      chunk
        .split('\n')
        .filter((line) => !line.trim().startsWith('#'))
        .join('\n')
        .trim()
    )
    .filter((chunk) => chunk.length > 0);

  return chunks.map((chunk) => {
    const apiVersionMatch = chunk.match(/^apiVersion:\s*['"]?([^\s'"#]+)['"]?/m);
    const kindMatch = chunk.match(/^kind:\s*['"]?([^\s'"#]+)['"]?/m);
    const metadataBlock = chunk.match(/^metadata:\s*\n((?:[ \t]+.+\n?)*)/m)?.[1] ?? '';
    const nameMatch = metadataBlock.match(/^[ \t]+name:\s*['"]?([^\s'"#]+)['"]?/m);
    const namespaceMatch = metadataBlock.match(/^[ \t]+namespace:\s*['"]?([^\s'"#]+)['"]?/m);
    return {
      apiVersion: apiVersionMatch?.[1] ?? null,
      kind: kindMatch?.[1] ?? null,
      name: nameMatch?.[1] ?? null,
      namespace: namespaceMatch?.[1] ?? null,
      isDeletePatch: /^\$patch:\s*delete\b/m.test(chunk),
    };
  });
}

test('Kustomize base resources and staging/production overlay patches resolve every target Kind/name cleanly', () => {
  const baseDir = path.join(ROOT, 'k8s/base');
  const baseKust = readText('k8s/base/kustomization.yaml');
  const resourceFiles = Array.from(baseKust.matchAll(/^\s*-\s+([A-Za-z0-9._/-]+\.yaml)\s*$/gm)).map(
    (m) => m[1]
  );
  assert.ok(
    resourceFiles.length >= 10,
    `Expected >=10 base resources, got ${resourceFiles.length}`
  );

  const baseInventory = new Set<string>();
  for (const rel of resourceFiles) {
    const full = path.join(baseDir, rel);
    assert.ok(fs.existsSync(full), `Missing k8s/base resource referenced in kustomization: ${rel}`);
    const docs = parseYamlDocs(fs.readFileSync(full, 'utf8'));
    assert.ok(docs.length >= 1, `Base manifest ${rel} must contain at least one YAML document`);
    for (const doc of docs) {
      assert.ok(doc.apiVersion, `${rel} document missing apiVersion`);
      assert.ok(doc.kind, `${rel} document missing kind`);
      assert.ok(doc.name, `${rel} document missing metadata.name`);
      baseInventory.add(`${doc.kind}/${doc.name}`);
    }
  }

  for (const envName of ['staging', 'production'] as const) {
    const overlayDir = path.join(ROOT, 'k8s/overlays', envName);
    const overlayKust = readText(`k8s/overlays/${envName}/kustomization.yaml`);
    assert.match(overlayKust, /^\s*-\s+\.\.\/\.\.\/base\s*$/m);

    const patchPaths = Array.from(
      overlayKust.matchAll(/^\s*-\s+path:\s+([A-Za-z0-9._/-]+\.yaml)\s*$/gm)
    ).map((m) => m[1]);
    assert.ok(
      patchPaths.length >= 5,
      `Expected >=5 patches in ${envName} overlay, got ${patchPaths.length}`
    );

    const seenTargets = new Set<string>();
    for (const patchRel of patchPaths) {
      const fullPatch = path.join(overlayDir, patchRel);
      assert.ok(fs.existsSync(fullPatch), `Missing ${envName} overlay patch: ${patchRel}`);
      const docs = parseYamlDocs(fs.readFileSync(fullPatch, 'utf8'));
      assert.ok(docs.length >= 1, `${envName} patch ${patchRel} contains no YAML documents`);
      for (const doc of docs) {
        assert.ok(doc.apiVersion, `${envName}/${patchRel} missing apiVersion`);
        assert.ok(doc.kind, `${envName}/${patchRel} missing kind`);
        assert.ok(doc.name, `${envName}/${patchRel} missing metadata.name`);
        const targetKey = `${doc.kind}/${doc.name}`;
        assert.ok(
          baseInventory.has(targetKey),
          `${envName}/${patchRel} targets ${targetKey}, which does not exist in k8s/base (${Array.from(baseInventory).join(', ')})`
        );
        assert.equal(
          seenTargets.has(targetKey),
          false,
          `${envName} overlay defines duplicate strategic-merge patch for ${targetKey}`
        );
        seenTargets.add(targetKey);
        if (doc.namespace !== null) {
          assert.equal(
            doc.namespace,
            'voxel-realms',
            `${envName}/${patchRel} (${targetKey}) has unexpected namespace "${doc.namespace}"`
          );
        }
      }
    }
  }
});

test('Firebase Firestore Rules Emulator configuration and CI verification job are wired cleanly', () => {
  const firebaseConfig = JSON.parse(readText('firebase.json')) as {
    firestore?: { rules?: string };
    emulators?: { firestore?: { host?: string; port?: number } };
  };
  assert.equal(firebaseConfig.firestore?.rules, 'firestore.rules');
  assert.equal(firebaseConfig.emulators?.firestore?.port, 8080);

  const emulatorScript = readText('scripts/verify-firestore-emulator.mjs');
  assert.match(emulatorScript, /REQUEST_TIME/);
  assert.match(emulatorScript, /creatergame31@gmail\.com/);
  assert.match(emulatorScript, /AbortSignal\.timeout/);

  const securityAudit = readText('.github/workflows/security_audit.yml');
  assert.match(securityAudit, /firestore-emulator:/);
  assert.match(securityAudit, /actions\/setup-java@v5/);
  assert.match(securityAudit, /emulators:exec --only firestore/);
  assert.match(securityAudit, /verify-firestore-emulator\.mjs/);
});

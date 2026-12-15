/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  APP_RELEASE_DATE_DISPLAY,
  APP_RELEASE_DATE_ISO,
  APP_RELEASE_TAG,
  APP_RELEASE_VERSION,
  REQUIRED_INDEPENDENT_SIGN_OFF_ROLES,
  REQUIRED_RELEASE_GATE_COUNT,
  auditReleaseEvidenceDocument,
  buildSignedTagCommands,
  evaluateReleaseVersionParity,
  extractSpecInfoVersion,
} from './releaseMetadata';

const ROOT = process.cwd();

function buildFullySignedEvidenceFixture(tag: string): string {
  const gates = Array.from({ length: 24 }, (_, idx) => {
    const id = idx + 1;
    return `- [x] **${id}. Gate ${id} verified** — Artifact digest sha256:abc123def456`;
  }).join('\n');

  const signOffs = REQUIRED_INDEPENDENT_SIGN_OFF_ROLES.map(
    (role, idx) => `| ${role} | @approver${idx + 1} | 13/12/2026 | APR-${idx + 101} |`
  ).join('\n');

  return [
    `# Voxel Realms RPG — Release Evidence (${tag})`,
    `- **Release Tag:** \`${tag}\``,
    `- **Commit SHA:** \`0123456789abcdef0123456789abcdef01234567\``,
    '',
    '## Mandatory 24-Gate Pre-Tag Checklist',
    gates,
    '',
    '## Independent Sign-Offs',
    '| Role | Name / Handle | Date (DD/MM/YYYY) | Approval Reference |',
    '| --- | --- | --- | --- |',
    signOffs,
    '',
  ].join('\n');
}

test('Canonical release metadata matches SemVer and ISO/display dates', () => {
  assert.equal(APP_RELEASE_VERSION, '1.6.2');
  assert.equal(APP_RELEASE_TAG, 'v1.6.2');
  assert.equal(APP_RELEASE_DATE_DISPLAY, '14/12/2026');
  assert.equal(APP_RELEASE_DATE_ISO, '2026-12-14');
  assert.equal(REQUIRED_RELEASE_GATE_COUNT, 24);
});

test('auditReleaseEvidenceDocument passes when all 24 gates and 4 independent sign-offs are complete', () => {
  const fixture = buildFullySignedEvidenceFixture('v1.6.2');
  const audit = auditReleaseEvidenceDocument(fixture, 'v1.6.2');

  assert.equal(audit.tagMatches, true);
  assert.equal(audit.totalGatesFound, 24);
  assert.equal(audit.completedGateIds.length, 24);
  assert.equal(audit.pendingGateIds.length, 0);
  assert.equal(audit.missingGateIds.length, 0);
  assert.equal(audit.signedOffRoles.length, 4);
  assert.equal(audit.pendingRoles.length, 0);
  assert.equal(audit.placeholderWarnings.length, 0);
  assert.equal(audit.readyToTag, true);
});

test('auditReleaseEvidenceDocument fails closed on unchecked gates, placeholders, and missing sign-offs', () => {
  const incomplete = buildFullySignedEvidenceFixture('v1.6.2')
    .replace('- [x] **9. Gate 9 verified**', '- [ ] **9. Gate 9 verified**')
    .replace('Artifact digest sha256:abc123def456', '<PENDING>')
    .replace('@approver4 | 13/12/2026 | APR-104', '<PENDING> | |');

  const audit = auditReleaseEvidenceDocument(incomplete, 'v1.6.2');
  assert.equal(audit.readyToTag, false);
  assert.ok(audit.pendingGateIds.includes(9));
  assert.ok(audit.pendingGateIds.includes(1));
  assert.ok(audit.placeholderWarnings.some((w) => w.includes('Gate #1')));
  assert.ok(audit.pendingRoles.includes('Independent Second Approver'));
});

test('evaluateReleaseVersionParity catches drift across manifest, API contracts, native/K8s, and docs', () => {
  const okResult = evaluateReleaseVersionParity({
    packageJsonVersion: '1.6.2',
    packageLockVersion: '1.6.2',
    appReleaseVersion: '1.6.2',
    openApi32Version: '1.6.2',
    openApi31Version: '1.6.2',
    asyncApiVersion: '1.6.2',
    readmeVersion: '1.6.2',
    roadmapVersion: '1.6.2',
    releaseNotesVersion: '1.6.2',
    badgesVersion: '1.6.2',
    vcpkgVersion: '1.6.2',
    cmakeVersion: '1.6.2',
    k8sDeploymentVersion: '1.6.2',
  });
  assert.equal(okResult.ok, true);
  assert.equal(okResult.mismatches.length, 0);

  const drifted = evaluateReleaseVersionParity({
    packageJsonVersion: '1.6.2',
    packageLockVersion: '1.5.1',
    appReleaseVersion: '1.6.2',
    openApi32Version: '1.5.1',
    openApi31Version: '1.6.2',
    asyncApiVersion: null,
    readmeVersion: '1.6.2',
    roadmapVersion: '1.6.2',
    releaseNotesVersion: '1.6.2',
    badgesVersion: '1.6.2',
    vcpkgVersion: '1.5.0',
    cmakeVersion: '1.6.2',
    k8sDeploymentVersion: '1.5.0',
  });
  assert.equal(drifted.ok, false);
  assert.equal(drifted.mismatches.length, 5);
});

test('buildSignedTagCommands produces valid signed git tag, verify, push, and attestation commands', () => {
  const cmds = buildSignedTagCommands('1.6.2');
  assert.equal(cmds[0], 'git tag -s v1.6.2 -m "Voxel Realms RPG v1.6.2"');
  assert.equal(cmds[1], 'git verify-tag v1.6.2');
  assert.equal(cmds[2], 'git push origin v1.6.2');
  assert.match(cmds[3], /VoxelRealmsRPG-v1\.6\.2-WebGL\.zip/);
});

test('Live workspace files maintain 100% v1.6.2 cross-stack version parity and valid 24-gate evidence structure', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
    version: string;
  };
  const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8')) as {
    version: string;
  };
  const openApi32 = fs.readFileSync(path.join(ROOT, 'docs/openapi.yaml'), 'utf8');
  const openApi31 = fs.readFileSync(path.join(ROOT, 'docs/openapi.3.1.yaml'), 'utf8');
  const asyncApi = fs.readFileSync(path.join(ROOT, 'docs/asyncapi.yaml'), 'utf8');
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const roadmap = fs.readFileSync(path.join(ROOT, 'ROADMAP.md'), 'utf8');
  const releaseNotes = fs.readFileSync(path.join(ROOT, 'RELEASE_NOTES.md'), 'utf8');
  const badges = fs.readFileSync(path.join(ROOT, 'badges.md'), 'utf8');
  const vcpkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vcpkg.json'), 'utf8')) as {
    'version-semver'?: string;
  };
  const cmake = fs.readFileSync(path.join(ROOT, 'CMakeLists.txt'), 'utf8');
  const k8sDeployment = fs.readFileSync(path.join(ROOT, 'k8s/base/deployment.yaml'), 'utf8');

  const parity = evaluateReleaseVersionParity({
    packageJsonVersion: pkg.version,
    packageLockVersion: lock.version,
    appReleaseVersion: APP_RELEASE_VERSION,
    openApi32Version: extractSpecInfoVersion(openApi32),
    openApi31Version: extractSpecInfoVersion(openApi31),
    asyncApiVersion: extractSpecInfoVersion(asyncApi),
    readmeVersion:
      readme.match(/\*\*Canonical Maturity Status:\*\*[^\n]*`v([0-9]+\.[0-9]+\.[0-9]+)`/)?.[1] ??
      null,
    roadmapVersion:
      roadmap.match(
        /\*\*Active Source Version \(`package\.json`\):\*\*\s*`([0-9]+\.[0-9]+\.[0-9]+)`/
      )?.[1] ?? null,
    releaseNotesVersion:
      releaseNotes.match(
        /Voxel Realms RPG: Open World MMORPG & Castle Warfare \(`v([0-9]+\.[0-9]+\.[0-9]+)`/
      )?.[1] ?? null,
    badgesVersion:
      badges.match(
        /Voxel Realms RPG: Open World MMORPG & Castle Warfare\*\* \(`v([0-9]+\.[0-9]+\.[0-9]+)`\)/
      )?.[1] ?? null,
    vcpkgVersion: vcpkg['version-semver'] ?? null,
    cmakeVersion:
      cmake.match(/project\(VoxelRealmsEngine\s+VERSION\s+([0-9]+\.[0-9]+\.[0-9]+)/)?.[1] ?? null,
    k8sDeploymentVersion:
      k8sDeployment.match(
        /app\.kubernetes\.io\/version:\s*['"]?([0-9]+\.[0-9]+\.[0-9]+)['"]?/
      )?.[1] ?? null,
  });

  assert.equal(
    parity.ok,
    true,
    `Cross-stack version drift detected:\n${parity.mismatches.join('\n')}`
  );

  const evidencePath = path.join(ROOT, 'docs', 'releases', `v${pkg.version}-evidence.md`);
  assert.equal(fs.existsSync(evidencePath), true, `Missing release evidence file: ${evidencePath}`);
  const evidenceAudit = auditReleaseEvidenceDocument(
    fs.readFileSync(evidencePath, 'utf8'),
    `v${pkg.version}`
  );
  assert.equal(evidenceAudit.tagMatches, true);
  assert.equal(evidenceAudit.totalGatesFound, 24);
  assert.equal(evidenceAudit.missingGateIds.length, 0);
});

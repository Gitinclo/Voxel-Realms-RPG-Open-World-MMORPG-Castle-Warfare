#!/usr/bin/env npx tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Voxel Realms RPG — Automated Release Preparation & 24-Gate Evidence Auditor
 *
 * Verifies cross-stack SemVer parity across package.json, package-lock.json,
 * src/game/releaseMetadata.ts, OpenAPI 3.2.0 / 3.1.0, AsyncAPI 3.0.0, and core
 * release documentation, audits the 24-gate pre-tag evidence checklist plus all
 * 4 independent sign-off roles, and prints the exact maintainer GPG/SSH signed-tag
 * and post-release GitHub Artifact Attestation commands.
 *
 * Usage:
 *   npm run release:prep
 *   npm run release:check
 *   npx tsx scripts/prepare-release.ts --tag v1.5.1 --evidence docs/releases/v1.5.1-evidence.md --require-complete-evidence
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  APP_RELEASE_VERSION,
  REQUIRED_INDEPENDENT_SIGN_OFF_ROLES,
  REQUIRED_RELEASE_GATE_COUNT,
  auditReleaseEvidenceDocument,
  buildSignedTagCommands,
  evaluateReleaseVersionParity,
  extractSpecInfoVersion,
} from '../src/game/releaseMetadata';
import { normalizeSemVer } from '../src/game/releasePackaging';

const ROOT = process.cwd();

interface CliOptions {
  tagOverride: string | null;
  evidenceOverride: string | null;
  requireCompleteEvidence: boolean;
  jsonOutput: boolean;
}

function parseCliArgs(argv: string[]): CliOptions {
  let tagOverride: string | null = null;
  let evidenceOverride: string | null = null;
  let requireCompleteEvidence = false;
  let jsonOutput = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--require-complete-evidence') {
      requireCompleteEvidence = true;
    } else if (arg === '--json') {
      jsonOutput = true;
    } else if (arg === '--tag' && argv[i + 1]) {
      tagOverride = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--tag=')) {
      tagOverride = arg.slice('--tag='.length);
    } else if (arg === '--evidence' && argv[i + 1]) {
      evidenceOverride = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--evidence=')) {
      evidenceOverride = arg.slice('--evidence='.length);
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        [
          'Usage: tsx scripts/prepare-release.ts [options]',
          '',
          'Options:',
          '  --tag <vX.Y.Z>                Verify against an explicit SemVer tag (defaults to v<package.json version>)',
          '  --evidence <path>             Path to the 24-gate release evidence markdown file',
          '  --require-complete-evidence   Fail closed (exit 1) unless all 24 gates & 4 sign-offs are complete',
          '  --json                        Emit machine-readable JSON report',
        ].join('\n')
      );
      process.exit(0);
    }
  }

  return { tagOverride, evidenceOverride, requireCompleteEvidence, jsonOutput };
}

function readWorkspaceFile(relPath: string): string {
  const fullPath = path.isAbsolute(relPath) ? relPath : path.join(ROOT, relPath);
  return fs.readFileSync(fullPath, 'utf8');
}

function main(): void {
  const opts = parseCliArgs(process.argv.slice(2));
  const pkg = JSON.parse(readWorkspaceFile('package.json')) as { version: string };
  const pkgLock = JSON.parse(readWorkspaceFile('package-lock.json')) as {
    version: string;
    packages?: Record<string, { version?: string }>;
  };

  const packageVersion = normalizeSemVer(pkg.version);
  const expectedTag = opts.tagOverride
    ? `v${normalizeSemVer(opts.tagOverride)}`
    : `v${packageVersion}`;
  const expectedSemVer = expectedTag.slice(1);

  const readme = readWorkspaceFile('README.md');
  const roadmap = readWorkspaceFile('ROADMAP.md');
  const releaseNotes = readWorkspaceFile('RELEASE_NOTES.md');
  const badges = readWorkspaceFile('badges.md');
  const vcpkg = JSON.parse(readWorkspaceFile('vcpkg.json')) as { 'version-semver'?: string };
  const cmake = readWorkspaceFile('CMakeLists.txt');
  const k8sDeployment = readWorkspaceFile('k8s/base/deployment.yaml');

  const parity = evaluateReleaseVersionParity({
    packageJsonVersion: pkg.version,
    packageLockVersion: pkgLock.packages?.['']?.version ?? pkgLock.version,
    appReleaseVersion: APP_RELEASE_VERSION,
    openApi32Version: extractSpecInfoVersion(readWorkspaceFile('docs/openapi.yaml')),
    openApi31Version: extractSpecInfoVersion(readWorkspaceFile('docs/openapi.3.1.yaml')),
    asyncApiVersion: extractSpecInfoVersion(readWorkspaceFile('docs/asyncapi.yaml')),
    readmeVersion:
      readme.match(
        /\*\*Canonical Maturity Status:\*\*[^\n]*\(`v([0-9]+\.[0-9]+\.[0-9]+)`\)/
      )?.[1] ?? null,
    roadmapVersion:
      roadmap.match(/\*\*Active Source Version \(`package\.json`\):\*\*\s*`([^`]+)`/)?.[1] ?? null,
    releaseNotesVersion:
      releaseNotes.match(
        /Voxel Realms RPG: Open World MMORPG & Castle Warfare \(`v([0-9]+\.[0-9]+\.[0-9]+)`/
      )?.[1] ?? null,
    badgesVersion:
      badges.match(
        /Voxel Realms RPG: Open World MMORPG & Castle Warfare\*\*\s*\(`v([0-9]+\.[0-9]+\.[0-9]+)`\)/
      )?.[1] ?? null,
    vcpkgVersion: vcpkg['version-semver'] ?? null,
    cmakeVersion:
      cmake.match(/project\(VoxelRealmsEngine\s+VERSION\s+([0-9]+\.[0-9]+\.[0-9]+)/)?.[1] ?? null,
    k8sDeploymentVersion:
      k8sDeployment.match(
        /app\.kubernetes\.io\/version:\s*['"]?([0-9]+\.[0-9]+\.[0-9]+)['"]?/
      )?.[1] ?? null,
  });

  const tagMatchesPackage = expectedSemVer === packageVersion;
  if (!tagMatchesPackage) {
    parity.mismatches.unshift(
      `Requested tag ${expectedTag} does not match package.json version ${packageVersion}`
    );
    parity.ok = false;
  }

  const evidenceRelPath = opts.evidenceOverride ?? `docs/releases/${expectedTag}-evidence.md`;
  const evidenceAbsPath = path.isAbsolute(evidenceRelPath)
    ? evidenceRelPath
    : path.join(ROOT, evidenceRelPath);

  if (!fs.existsSync(evidenceAbsPath)) {
    const errorMsg = `Missing release evidence file: ${evidenceRelPath} (create from docs/release-evidence-template.md).`;
    if (opts.jsonOutput) {
      console.log(JSON.stringify({ ok: false, parity, error: errorMsg }, null, 2));
    } else {
      console.error(`[ReleasePrep] ERROR: ${errorMsg}`);
    }
    process.exit(1);
  }

  const evidenceMarkdown = fs.readFileSync(evidenceAbsPath, 'utf8');
  const audit = auditReleaseEvidenceDocument(evidenceMarkdown, expectedTag);
  const signedTagCommands = buildSignedTagCommands(expectedTag);

  const structuralOk = parity.ok && audit.errors.length === 0;
  const fullGateOk = structuralOk && audit.readyToTag;
  const exitOk = opts.requireCompleteEvidence ? fullGateOk : structuralOk;

  if (opts.jsonOutput) {
    console.log(
      JSON.stringify(
        {
          ok: exitOk,
          expectedTag,
          evidenceFile: evidenceRelPath,
          requireCompleteEvidence: opts.requireCompleteEvidence,
          parity,
          audit,
          signedTagCommands,
        },
        null,
        2
      )
    );
  } else {
    console.log(`=== Voxel Realms RPG Release Preparation Audit (${expectedTag}) ===`);
    console.log(
      `[Parity] ${parity.ok ? 'PASS' : 'FAIL'} — Canonical SemVer: ${parity.expectedVersion} (${parity.expectedTag})`
    );
    if (!parity.ok) {
      for (const mismatch of parity.mismatches) {
        console.error(`  - MISMATCH: ${mismatch}`);
      }
    }

    console.log(`[Evidence] File: ${evidenceRelPath}`);
    console.log(
      `  - Gates found: ${audit.totalGatesFound}/${REQUIRED_RELEASE_GATE_COUNT} | Completed: ${audit.completedGateIds.length}/${REQUIRED_RELEASE_GATE_COUNT} | Pending: ${audit.pendingGateIds.length}`
    );
    console.log(
      `  - Independent Sign-Offs: ${audit.signedOffRoles.length}/${REQUIRED_INDEPENDENT_SIGN_OFF_ROLES.length} (${audit.signedOffRoles.join(', ') || 'none'})`
    );

    if (audit.errors.length > 0) {
      for (const err of audit.errors) {
        console.error(`  - STRUCTURE ERROR: ${err}`);
      }
    }

    if (audit.pendingGateIds.length > 0) {
      console.log(`  - Pending Gate IDs: ${audit.pendingGateIds.join(', ')}`);
    }
    if (audit.pendingRoles.length > 0) {
      console.log(`  - Pending Sign-Off Roles: ${audit.pendingRoles.join(', ')}`);
    }
    if (audit.placeholderWarnings.length > 0) {
      for (const warning of audit.placeholderWarnings) {
        console.log(`  - Pending Placeholder: ${warning}`);
      }
    }

    console.log(
      `[Tag Readiness] ${audit.readyToTag ? 'READY FOR SIGNED TAG' : 'BLOCKED — COMPLETE REMAINING EXTERNAL GATES & INDEPENDENT SIGN-OFFS BEFORE TAGGING'}`
    );
    console.log('');
    console.log('Signed-Tag & Post-Release Verification Commands (run after all 24 gates pass):');
    for (const cmd of signedTagCommands) {
      console.log(`  ${cmd}`);
    }
  }

  if (!exitOk) {
    if (!opts.jsonOutput && opts.requireCompleteEvidence && !audit.readyToTag) {
      console.error(
        `[ReleasePrep] FAIL-CLOSED: --require-complete-evidence requires all ${REQUIRED_RELEASE_GATE_COUNT} gates and all ${REQUIRED_INDEPENDENT_SIGN_OFF_ROLES.length} independent sign-off roles to be complete with zero unresolved placeholders.`
      );
    }
    process.exit(1);
  }
}

main();

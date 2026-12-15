/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { normalizeSemVer } from './releasePackaging';

/**
 * Canonical single-source-of-truth application release metadata for Voxel Realms RPG.
 * Consumed by the Title Screen, in-game HUD, 9-Pillar System Validator, release packager,
 * and cross-stack parity checks.
 *
 * Note: The legal EULA effective revision (`EULA_VERSION` in `src/game/eula.ts`) is intentionally
 * decoupled from patch releases so existing player acceptance receipts remain valid unless legal
 * terms themselves are amended.
 */
export const APP_RELEASE_VERSION = '1.6.2' as const;
export const APP_RELEASE_TAG = `v${APP_RELEASE_VERSION}` as const;
export const APP_RELEASE_DATE_DISPLAY = '14/12/2026' as const;
export const APP_RELEASE_DATE_ISO = '2026-12-14' as const;
export const REQUIRED_RELEASE_GATE_COUNT = 24 as const;

export const REQUIRED_INDEPENDENT_SIGN_OFF_ROLES = [
  'Release Engineering Lead',
  'Security Reviewer',
  'Legal Counsel',
  'Independent Second Approver',
] as const;

export interface ReleaseGateStatus {
  id: number;
  title: string;
  checked: boolean;
  hasUnresolvedPlaceholder: boolean;
}

export interface ReleaseEvidenceAuditResult {
  expectedTag: string;
  tagMatches: boolean;
  totalGatesFound: number;
  expectedGates: number;
  gates: ReleaseGateStatus[];
  completedGateIds: number[];
  pendingGateIds: number[];
  missingGateIds: number[];
  signedOffRoles: string[];
  pendingRoles: string[];
  placeholderWarnings: string[];
  readyToTag: boolean;
  errors: string[];
}

export interface CrossStackVersionSnapshot {
  packageJsonVersion: string;
  packageLockVersion: string;
  appReleaseVersion: string;
  openApi32Version: string | null;
  openApi31Version: string | null;
  asyncApiVersion: string | null;
  readmeVersion: string | null;
  roadmapVersion: string | null;
  releaseNotesVersion: string | null;
  badgesVersion: string | null;
  vcpkgVersion?: string | null;
  cmakeVersion?: string | null;
  k8sDeploymentVersion?: string | null;
}

export interface ReleaseVersionParityResult {
  ok: boolean;
  expectedVersion: string;
  expectedTag: string;
  mismatches: string[];
}

const UNRESOLVED_PLACEHOLDER_PATTERNS: RegExp[] = [
  /<PENDING\b/i,
  /<40-char-sha>/i,
  /<GitHub Actions/i,
  /_{3,}/,
  /\bvX\.Y\.Z\b/,
];

function containsUnresolvedPlaceholder(text: string): boolean {
  return UNRESOLVED_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Extracts `info.version` from an OpenAPI or AsyncAPI YAML contract header.
 */
export function extractSpecInfoVersion(yamlText: string): string | null {
  const infoBlockMatch = yamlText.match(/^info:\s*\n((?:[ \t]+.+\n?)*)/m);
  if (!infoBlockMatch) return null;
  const versionMatch = infoBlockMatch[1].match(
    /^[ \t]+version:\s*['"]?([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?)['"]?/m
  );
  return versionMatch ? versionMatch[1] : null;
}

/**
 * Verifies cross-stack SemVer alignment across package manifest, lockfile, canonical app
 * constants, API specifications, and top-level release documentation.
 */
export function evaluateReleaseVersionParity(
  snapshot: CrossStackVersionSnapshot
): ReleaseVersionParityResult {
  const expectedVersion = normalizeSemVer(snapshot.packageJsonVersion);
  const expectedTag = `v${expectedVersion}`;
  const mismatches: string[] = [];

  const checkField = (label: string, actual: string | null): void => {
    if (!actual) {
      mismatches.push(`${label}: missing version (expected ${expectedVersion})`);
      return;
    }
    const normalized = actual.trim().replace(/^v/i, '');
    if (normalized !== expectedVersion) {
      mismatches.push(`${label}: found ${normalized} (expected ${expectedVersion})`);
    }
  };

  checkField('package-lock.json', snapshot.packageLockVersion);
  checkField('APP_RELEASE_VERSION', snapshot.appReleaseVersion);
  checkField('docs/openapi.yaml (OpenAPI 3.2.0)', snapshot.openApi32Version);
  checkField('docs/openapi.3.1.yaml (OpenAPI 3.1.0)', snapshot.openApi31Version);
  checkField('docs/asyncapi.yaml (AsyncAPI 3.0.0)', snapshot.asyncApiVersion);
  checkField('README.md', snapshot.readmeVersion);
  checkField('ROADMAP.md', snapshot.roadmapVersion);
  checkField('RELEASE_NOTES.md', snapshot.releaseNotesVersion);
  checkField('badges.md', snapshot.badgesVersion);
  if (snapshot.vcpkgVersion !== undefined) {
    checkField('vcpkg.json', snapshot.vcpkgVersion);
  }
  if (snapshot.cmakeVersion !== undefined) {
    checkField('CMakeLists.txt', snapshot.cmakeVersion);
  }
  if (snapshot.k8sDeploymentVersion !== undefined) {
    checkField('k8s/base/deployment.yaml', snapshot.k8sDeploymentVersion);
  }

  return {
    ok: mismatches.length === 0,
    expectedVersion,
    expectedTag,
    mismatches,
  };
}

/**
 * Audits a 24-gate release evidence Markdown record (`docs/releases/vX.Y.Z-evidence.md`).
 * Fails closed (`readyToTag = false`) if any gate `1..24` is missing, unchecked, still
 * contains placeholder values, or if any of the 4 independent sign-off roles is unsigned.
 */
export function auditReleaseEvidenceDocument(
  markdown: string,
  expectedTag: string
): ReleaseEvidenceAuditResult {
  const normalizedSemVer = normalizeSemVer(expectedTag);
  const canonicalTag = `v${normalizedSemVer}`;
  const errors: string[] = [];
  const placeholderWarnings: string[] = [];

  const releaseTagLine = markdown.match(/^\-\s+\*\*Release Tag:\*\*\s*(.+)$/m)?.[1] ?? '';
  const tagMatches = releaseTagLine.includes(`\`${canonicalTag}\``);
  if (!tagMatches) {
    errors.push(`Release Tag header does not match ${canonicalTag}.`);
  }

  const commitShaLine = markdown.match(/^\-\s+\*\*Commit SHA:\*\*\s*(.+)$/m)?.[1] ?? '';
  if (!commitShaLine || containsUnresolvedPlaceholder(commitShaLine)) {
    placeholderWarnings.push('Commit SHA header is still pending.');
  }

  const gateMap = new Map<number, ReleaseGateStatus>();
  const gateRegex = /^-\s+\[([ xX])\]\s+\*\*(\d+)\.\s+([^*]+)\*\*(.*)$/gm;
  for (const match of markdown.matchAll(gateRegex)) {
    const checked = match[1].toLowerCase() === 'x';
    const id = Number(match[2]);
    const title = match[3].trim();
    const restOfLine = match[4] ?? '';
    const hasUnresolvedPlaceholder = containsUnresolvedPlaceholder(restOfLine);
    gateMap.set(id, { id, title, checked, hasUnresolvedPlaceholder });
    if (checked && hasUnresolvedPlaceholder) {
      placeholderWarnings.push(
        `Gate #${id} (${title}) is checked but still contains placeholder text.`
      );
    }
  }

  const gates: ReleaseGateStatus[] = [];
  const completedGateIds: number[] = [];
  const pendingGateIds: number[] = [];
  const missingGateIds: number[] = [];

  for (let id = 1; id <= REQUIRED_RELEASE_GATE_COUNT; id += 1) {
    const gate = gateMap.get(id);
    if (!gate) {
      missingGateIds.push(id);
      errors.push(`Missing mandatory release gate #${id}.`);
      continue;
    }
    gates.push(gate);
    if (gate.checked && !gate.hasUnresolvedPlaceholder) {
      completedGateIds.push(id);
    } else {
      pendingGateIds.push(id);
    }
  }

  const signedOffRoles: string[] = [];
  const pendingRoles: string[] = [];
  for (const role of REQUIRED_INDEPENDENT_SIGN_OFF_ROLES) {
    const escapedRole = role.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rowMatch = markdown.match(
      new RegExp(`^\\|\\s*${escapedRole}\\s*\\|([^\\n]+)\\|\\s*$`, 'm')
    );
    if (!rowMatch) {
      pendingRoles.push(role);
      errors.push(`Missing independent sign-off row for "${role}".`);
      continue;
    }
    const cells = rowMatch[1].split('|').map((cell) => cell.trim());
    const [nameHandle = '', dateStr = '', approvalRef = ''] = cells;
    const isComplete =
      nameHandle.length > 0 &&
      dateStr.length > 0 &&
      approvalRef.length > 0 &&
      !containsUnresolvedPlaceholder(nameHandle) &&
      !containsUnresolvedPlaceholder(dateStr) &&
      !containsUnresolvedPlaceholder(approvalRef);
    if (isComplete) {
      signedOffRoles.push(role);
    } else {
      pendingRoles.push(role);
    }
  }

  const readyToTag =
    tagMatches &&
    missingGateIds.length === 0 &&
    pendingGateIds.length === 0 &&
    pendingRoles.length === 0 &&
    placeholderWarnings.length === 0 &&
    errors.length === 0;

  return {
    expectedTag: canonicalTag,
    tagMatches,
    totalGatesFound: gates.length,
    expectedGates: REQUIRED_RELEASE_GATE_COUNT,
    gates,
    completedGateIds,
    pendingGateIds,
    missingGateIds,
    signedOffRoles,
    pendingRoles,
    placeholderWarnings,
    readyToTag,
    errors,
  };
}

/**
 * Generates exact maintainer commands for creating, verifying, and pushing a signed Git tag
 * and verifying post-release GitHub Artifact Attestations.
 */
export function buildSignedTagCommands(rawVersion: string): string[] {
  const semver = normalizeSemVer(rawVersion);
  const tag = `v${semver}`;
  return [
    `git tag -s ${tag} -m "Voxel Realms RPG ${tag}"`,
    `git verify-tag ${tag}`,
    `git push origin ${tag}`,
    `gh attestation verify VoxelRealmsRPG-${tag}-WebGL.zip --repo Gitinclo/Voxel-Realms-RPG-Open-World-MMORPG-Castle-Warfare`,
  ];
}

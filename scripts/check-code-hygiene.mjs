/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Automated static code-hygiene & security-guardrail linter for Voxel Realms RPG.
 * Enforces zero unsafe suppression comments, zero raw HTML/eval injection,
 * zero `: any` annotations in production source files, and explicit AbortSignal
 * timeout hygiene on raw client fetch() calls.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');

const FORBIDDEN_COMMENT_PATTERNS = [
  { name: '@ts-ignore', regex: /@ts-ignore\b/ },
  { name: '@ts-expect-error', regex: /@ts-expect-error\b/ },
  { name: 'eslint-disable', regex: /eslint-disable\b/ },
];

const FORBIDDEN_CODE_PATTERNS = [
  { name: 'dangerouslySetInnerHTML', regex: /\bdangerouslySetInnerHTML\b/ },
  { name: 'innerHTML assignment', regex: /\.innerHTML\s*=/ },
  { name: 'eval() call', regex: /\beval\s*\(/ },
  { name: 'window.alert() call', regex: /\bwindow\.alert\s*\(/ },
  { name: 'explicit `: any` type', regex: /:\s*any\b/ },
];

function walkTsFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTsFiles(full, out);
    } else if (
      (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.test.tsx') &&
      !entry.name.endsWith('.d.ts')
    ) {
      out.push(full);
    }
  }
  return out;
}

const violations = [];
const files = walkTsFiles(SRC_DIR);

for (const filePath of files) {
  const relPath = path.relative(ROOT, filePath);
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    for (const rule of FORBIDDEN_COMMENT_PATTERNS) {
      if (rule.regex.test(rawLine)) {
        violations.push(`${relPath}:${i + 1} — forbidden ${rule.name}`);
      }
    }
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) {
      continue;
    }
    const codeOnly = rawLine.replace(/\/\/.*$/, '');
    for (const rule of FORBIDDEN_CODE_PATTERNS) {
      if (rule.regex.test(codeOnly)) {
        violations.push(`${relPath}:${i + 1} — forbidden ${rule.name}`);
      }
    }
  }

  // Enforce explicit timeout signal on raw fetch() in client UI/hooks/lib
  if (
    relPath.startsWith('src/components/') ||
    relPath.startsWith('src/hooks/') ||
    relPath.startsWith('src/lib/')
  ) {
    const rawFetchMatches = content.match(/\bfetch\s*\(/g);
    if (rawFetchMatches && rawFetchMatches.length > 0 && !content.includes('AbortSignal')) {
      violations.push(
        `${relPath} — contains raw fetch() call(s) without AbortSignal timeout protection`
      );
    }
  }
}

if (violations.length > 0) {
  console.error(`[CodeHygiene] FAILED (${violations.length} violation(s)):`);
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  process.exit(1);
}

console.log(
  `[CodeHygiene] OK: ${files.length} production TypeScript/TSX files verified (0 forbidden patterns, client fetch timeout hygiene intact).`
);

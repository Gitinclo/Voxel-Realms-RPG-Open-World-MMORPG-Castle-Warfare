/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  buildContentSecurityPolicy,
  isTrustProxyEnabled,
  resolveTrustProxySetting,
} from './securityHeaders';

test('production CSP removes unsafe-eval and restricts frame-ancestors by default', () => {
  const prodCsp = buildContentSecurityPolicy({ isProduction: true, allowPreviewIframe: false });
  assert.equal(prodCsp.includes("'unsafe-eval'"), false);
  assert.equal(prodCsp.includes("script-src 'self' https://apis.google.com"), true);
  assert.equal(prodCsp.includes("frame-ancestors 'self'"), true);
  assert.equal(prodCsp.includes('aistudio.google.com'), false);
});

test('development CSP permits Vite script transforms and preview iframe ancestors', () => {
  const devCsp = buildContentSecurityPolicy({ isProduction: false });
  assert.equal(devCsp.includes("'unsafe-eval'"), true);
  assert.equal(devCsp.includes('aistudio.google.com'), true);

  const prodPreviewCsp = buildContentSecurityPolicy({
    isProduction: true,
    allowPreviewIframe: true,
  });
  assert.equal(prodPreviewCsp.includes("'unsafe-eval'"), false);
  assert.equal(prodPreviewCsp.includes('aistudio.google.com'), true);
});

test('resolveTrustProxySetting defaults to loopback and parses explicit CIDR/hop overrides', () => {
  assert.equal(resolveTrustProxySetting(undefined), 'loopback');
  assert.equal(resolveTrustProxySetting('false'), false);
  assert.equal(isTrustProxyEnabled(resolveTrustProxySetting('0')), false);
  assert.equal(resolveTrustProxySetting('1'), 1);
  assert.equal(resolveTrustProxySetting('99'), 8);
  assert.deepEqual(resolveTrustProxySetting('127.0.0.1, 10.0.0.0/8'), ['127.0.0.1', '10.0.0.0/8']);
  assert.deepEqual(resolveTrustProxySetting('::1, fc00::/7'), ['::1', 'fc00::/7']);

  // Malformed or garbage VOXEL_TRUST_PROXY values must safely fall back without crashing Express
  const garbageSetting = resolveTrustProxySetting('Jdjdksjyeowkwyrsv-+tu 7&j&d"7+try u');
  assert.equal(garbageSetting, 'loopback');
  assert.equal(resolveTrustProxySetting('10.0.0.0/99'), 'loopback');
  assert.equal(resolveTrustProxySetting('not-an-ip, 127.0.0.1'), '127.0.0.1');

  const app = express();
  assert.doesNotThrow(() => {
    app.set('trust proxy', garbageSetting);
  });
});

test('nginx.conf production CSP removes unsafe-inline and unsafe-eval from script-src', () => {
  const nginxConf = fs.readFileSync(path.join(process.cwd(), 'nginx.conf'), 'utf8');
  const scriptSrcMatches = Array.from(nginxConf.matchAll(/script-src\s+([^;"]+)/g), (m) => m[1]);
  assert.ok(scriptSrcMatches.length >= 3, 'Expected script-src directives in nginx.conf');
  for (const directive of scriptSrcMatches) {
    assert.equal(
      directive.includes("'unsafe-eval'"),
      false,
      'nginx.conf must not allow unsafe-eval'
    );
    assert.equal(
      directive.includes("'unsafe-inline'"),
      false,
      'nginx.conf must not allow unsafe-inline in script-src'
    );
  }
});

test('nginx.conf Permissions-Policy blocks usb, hid, serial, and bluetooth hardware bridges', () => {
  const nginxConf = fs.readFileSync(path.join(process.cwd(), 'nginx.conf'), 'utf8');
  const policyMatches = Array.from(
    nginxConf.matchAll(/Permissions-Policy\s+"([^"]+)"/g),
    (m) => m[1]
  );
  assert.ok(policyMatches.length >= 3, 'Expected Permissions-Policy headers in nginx.conf');
  for (const policy of policyMatches) {
    for (const token of ['usb=()', 'hid=()', 'serial=()', 'bluetooth=()']) {
      assert.equal(
        policy.includes(token),
        true,
        `nginx.conf Permissions-Policy must block ${token}`
      );
    }
  }
});

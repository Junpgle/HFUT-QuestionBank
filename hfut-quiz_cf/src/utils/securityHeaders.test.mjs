import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const headersText = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');

function extractGlobalHeaders(text) {
  const lines = text.split(/\r?\n/);
  const result = new Map();
  let inGlobal = false;
  for (const line of lines) {
    if (!line.trim()) {
      if (inGlobal && result.size > 0) break;
      continue;
    }
    if (!/^\s/.test(line)) {
      inGlobal = line.trim() === '/*';
      continue;
    }
    if (inGlobal) {
      const idx = line.indexOf(':');
      if (idx > 0) {
        result.set(line.slice(0, idx).trim().toLowerCase(), line.slice(idx + 1).trim());
      }
    }
  }
  return result;
}

function getInlineScriptHashes(fileUrl) {
  const html = readFileSync(fileUrl, 'utf8');
  return [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(
    (match) => `'sha256-${createHash('sha256').update(match[1], 'utf8').digest('base64')}'`
  );
}

test('public/_headers 定义全局安全响应头且 script-src 禁用 unsafe-inline/unsafe-eval', () => {
  const headers = extractGlobalHeaders(headersText);
  assert.equal(headers.get('x-frame-options'), 'DENY');
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.ok(headers.get('referrer-policy'), 'missing Referrer-Policy');
  assert.ok(headers.get('permissions-policy'), 'missing Permissions-Policy');

  const csp = headers.get('content-security-policy');
  assert.ok(csp, 'missing Content-Security-Policy');
  const scriptSrc = csp.split(';').map((s) => s.trim()).find((d) => d.startsWith('script-src '));
  assert.ok(scriptSrc, 'missing script-src directive');
  assert.doesNotMatch(scriptSrc, /'unsafe-inline'/);
  assert.doesNotMatch(scriptSrc, /'unsafe-eval'/);
  assert.ok(scriptSrc.includes('https://static.cloudflareinsights.com'), 'Cloudflare Web Analytics script origin must be explicitly allowed');
});

test('CSP script-src 包含 index.html 与 recovery.html 所有内联脚本的精确 SHA-256 哈希', () => {
  const headers = extractGlobalHeaders(headersText);
  const csp = headers.get('content-security-policy') || '';
  const scriptSrc = csp.split(';').map((s) => s.trim()).find((d) => d.startsWith('script-src ')) || '';

  for (const rel of ['../../index.html', '../../public/recovery.html']) {
    const hashes = getInlineScriptHashes(new URL(rel, import.meta.url));
    assert.ok(hashes.length > 0, `expected inline script in ${rel}`);
    for (const hash of hashes) {
      assert.ok(scriptSrc.includes(hash), `${rel} inline script hash ${hash} missing from script-src: ${scriptSrc}`);
    }
  }
});

test('assets 子目录提供独立 404 页，避免缺失分包被 SPA 回退成 index.html 后被长期缓存', () => {
  const notFoundHtml = readFileSync(new URL('../../public/assets/404.html', import.meta.url), 'utf8');
  assert.match(notFoundHtml, /404/);
  assert.equal(getInlineScriptHashes(new URL('../../public/assets/404.html', import.meta.url)).length, 0);
});

test('普通入口程序文件复用前须重新验证，避免长期复用异常响应', () => {
  const assets = headersText.split('\n/assets/*\n')[1]?.split('\n\n')[0];
  assert.match(assets, /Cache-Control: no-cache, must-revalidate/);
  assert.doesNotMatch(assets, /immutable/);
});

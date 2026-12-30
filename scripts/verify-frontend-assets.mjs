#!/usr/bin/env node
import {readdir} from 'node:fs/promises';
import {join, relative, sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const DEFAULT_ORIGINS = 'https://qbank.junpgle.dev,https://qbank.junpgle.me';
const DEFAULT_ZONES = 'junpgle.dev,junpgle.me';
const PURGE_BATCH_SIZE = 30;

export function expectedAssetContentType(pathname) {
  if (/\.m?js$/i.test(pathname)) return 'javascript';
  if (/\.css$/i.test(pathname)) return 'text/css';
  return null;
}

export function classifyAssetResponse(status, contentType, pathname) {
  const type = String(contentType || '').toLowerCase();
  if (status === 403) return {ok: true, skipped: 'filtered'};
  if (status !== 200) return {ok: false, reason: `HTTP ${status}`};
  if (type.includes('text/html')) return {ok: false, reason: 'content-type text/html'};
  const expected = expectedAssetContentType(pathname);
  if (expected && !type.includes(expected)) {
    return {ok: false, reason: `content-type ${type || 'missing'}（期望 ${expected}）`};
  }
  return {ok: true};
}

export function chunk(items, size) {
  const result = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

export function findZoneForHost(hostname, zones) {
  const host = String(hostname || '').toLowerCase();
  return [...zones]
    .map(zone => String(zone || '').toLowerCase().trim())
    .filter(Boolean)
    .filter(zone => host === zone || host.endsWith(`.${zone}`))
    .sort((a, b) => b.length - a.length)[0] || null;
}

export async function collectAssetFiles(distDir) {
  const assetsDir = join(distDir, 'assets');
  const out = [];
  const walk = async dir => {
    for (const entry of await readdir(dir, {withFileTypes: true})) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile() && entry.name !== '404.html') out.push(relative(assetsDir, full).split(sep).join('/'));
    }
  };
  await walk(assetsDir);
  return out.sort();
}

async function readUrl(fetchImpl, url) {
  const response = await fetchImpl(url, {redirect: 'follow', headers: {'Cache-Control': 'no-cache'}, signal: AbortSignal.timeout(15000)});
  const result = {status: response.status, contentType: response.headers.get('content-type') || ''};
  try { await response.body?.cancel(); } catch { /* ignore */ }
  return result;
}

export async function verifyAssetUrl({origin, pathname, fetchImpl = fetch}) {
  const url = `${origin.replace(/\/+$/, '')}/assets/${pathname}`;
  try {
    const {status, contentType} = await readUrl(fetchImpl, url);
    const verdict = classifyAssetResponse(status, contentType, pathname);
    return {origin, pathname, url, status, contentType, ...verdict};
  } catch (error) {
    return {origin, pathname, url, ok: false, reason: `请求失败：${error?.message || error}`};
  }
}

export async function verifyAssetsOnOrigin({origin, assets, fetchImpl = fetch, concurrency = 8}) {
  const results = new Array(assets.length);
  let next = 0;
  const worker = async () => {
    while (next < assets.length) {
      const index = next++;
      results[index] = await verifyAssetUrl({origin, pathname: assets[index], fetchImpl});
    }
  };
  await Promise.all(Array.from({length: Math.min(concurrency, assets.length)}, worker));
  return results;
}

async function resolveZoneId({zone, token, fetchImpl = fetch}) {
  const response = await fetchImpl(`https://api.cloudflare.com/client/v4/zones?name=${encodeURIComponent(zone)}`, {
    headers: {Authorization: `Bearer ${token}`},
  });
  const payload = await response.json().catch(() => ({}));
  if (response.ok && payload?.success && payload?.result?.length === 0) {
    throw new Error(`Cloudflare 未返回可见的 Zone ${zone}，请核对域名以及 CLOUDFLARE_CACHE_PURGE_TOKEN 的 Zone Read 权限和资源范围`);
  }
  const id = payload?.result?.[0]?.id;
  if (!response.ok || !payload?.success || !id) {
    const detail = payload?.errors?.map(item => `${item.code || ''} ${item.message || ''}`.trim()).join('; ') || `HTTP ${response.status}`;
    throw new Error(`无法查询 Cloudflare Zone ${zone}：${detail}`);
  }
  return id;
}

async function purgeFiles({zoneId, urls, token, fetchImpl = fetch}) {
  for (const batch of chunk(urls, PURGE_BATCH_SIZE)) {
    const response = await fetchImpl(`https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`, {
      method: 'POST',
      headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'},
      body: JSON.stringify({files: batch}),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload?.success) {
      const detail = payload?.errors?.map(item => `${item.code || ''} ${item.message || ''}`.trim()).join('; ') || `HTTP ${response.status}`;
      throw new Error(`Cloudflare 缓存清理失败（${zoneId}）：${detail}；请确认缓存凭据具备 Zone→Zone Read 与 Zone→Cache Purge 权限`);
    }
  }
}

export async function verifyAndRepairAssets({
  distDir,
  origins = DEFAULT_ORIGINS.split(','),
  zones = DEFAULT_ZONES.split(','),
  token = '',
  fetchImpl = fetch,
  concurrency = 8,
  propagationAttempts = 8,
  pollAttempts = 15,
  pollDelayMs = 4000,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms)),
  log = console.log,
} = {}) {
  const assets = await collectAssetFiles(distDir);
  if (!assets.length) throw new Error(`未在 ${distDir}/assets 找到构建资源`);
  const normalizedOrigins = origins.map(origin => origin.trim().replace(/\/+$/, '')).filter(Boolean);
  const normalizedZones = zones.map(zone => zone.trim()).filter(Boolean);

  let bad = [];
  const allResults = [];
  for (const origin of normalizedOrigins) {
    const results = await verifyAssetsOnOrigin({origin, assets, fetchImpl, concurrency});
    allResults.push(...results);
    const originBad = results.filter(result => !result.ok);
    if (originBad.length) log(`[verify-assets] ${origin} 发现 ${originBad.length} 个异常资源：${originBad.slice(0, 10).map(item => `${item.pathname}（${item.reason}）`).join('，')}${originBad.length > 10 ? ' 等' : ''}`);
    bad.push(...originBad);
  }
  const skipped = allResults.filter(result => result.skipped).length;
  log(`[verify-assets] 已检查 ${assets.length} 个构建资源 × ${normalizedOrigins.length} 个域名，异常 ${bad.length} 个${skipped ? `，跳过 403 ${skipped} 个` : ''}。`);
  if (!bad.length) return {assets: assets.length, checked: allResults.length, bad: [], repaired: []};

  // 发布切换可能短暂返回旧站点内容。仅重新请求异常 URL，403 不能证明异常已恢复。
  const recheck = async (items, attempts, phase, backoff = false) => {
    let pending = items;
    for (let attempt = 1; pending.length && attempt <= attempts; attempt++) {
      await sleep(pollDelayMs * (backoff ? Math.min(attempt, 5) : 1));
      const remaining = [];
      for (const origin of normalizedOrigins) {
        const group = pending.filter(item => item.origin === origin);
        if (!group.length) continue;
        const results = await verifyAssetsOnOrigin({origin, assets: group.map(item => item.pathname), fetchImpl, concurrency});
        results.forEach((result, index) => {
          if (!result.ok || result.skipped) remaining.push(result.skipped ? group[index] : result);
        });
      }
      pending = remaining;
      log(`[verify-assets] ${phase}复检 ${attempt}/${attempts}，仍有 ${pending.length} 个异常资源。`);
    }
    return pending;
  };
  bad = await recheck(bad, propagationAttempts, '等待部署生效后', true);
  if (!bad.length) return {assets: assets.length, checked: allResults.length, bad: [], repaired: []};

  if (!token) {
    throw new Error(`仍有 ${bad.length} 个异常资源：${bad.slice(0, 10).map(item => item.url).join('，')}。缺少 CLOUDFLARE_CACHE_PURGE_TOKEN（Zone→Zone Read 与 Zone→Cache Purge 权限）。`);
  }

  const byZone = new Map();
  for (const item of bad) {
    const hostname = new URL(item.origin).hostname;
    const zone = findZoneForHost(hostname, normalizedZones);
    if (!zone) throw new Error(`无法为域名 ${hostname} 匹配缓存 Zone，请在 QBANK_CACHE_ZONES 中补充`);
    if (!byZone.has(zone)) byZone.set(zone, []);
    byZone.get(zone).push(item);
  }
  for (const [zone, items] of byZone.entries()) {
    const zoneId = await resolveZoneId({zone, token, fetchImpl});
    const urls = [...new Set(items.map(item => item.url))];
    log(`[verify-assets] 清理 ${zone} 异常资源缓存 ${urls.length} 个…`);
    await purgeFiles({zoneId, urls, token, fetchImpl});
  }

  const remaining = await recheck(bad, pollAttempts, '清理缓存后');
  if (!remaining.length) {
    return {assets: assets.length, checked: allResults.length, bad, repaired: bad.map(item => item.url)};
  }
  throw new Error(`清理缓存后仍有异常资源：${remaining.slice(0, 10).map(item => `${item.url}（${item.reason}）`).join('，')}${remaining.length > 10 ? ' 等' : ''}`);
}

async function main() {
  const distDir = process.env.DIST_DIR || 'hfut-quiz_cf/dist';
  const origins = (process.env.QBANK_VERIFY_ORIGINS || DEFAULT_ORIGINS).split(',').map(value => value.trim()).filter(Boolean);
  const zones = (process.env.QBANK_CACHE_ZONES || DEFAULT_ZONES).split(',').map(value => value.trim()).filter(Boolean);
  const token = process.env.CLOUDFLARE_CACHE_PURGE_TOKEN?.trim() || '';
  await verifyAndRepairAssets({distDir, origins, zones, token});
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => {
    console.error(`[verify-assets] ${error?.message || error}`);
    process.exit(1);
  });
}

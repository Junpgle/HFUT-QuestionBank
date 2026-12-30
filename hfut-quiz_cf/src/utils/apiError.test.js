import test from 'node:test';
import assert from 'node:assert/strict';
import {isApiLimitError, normalizeNonJsonError} from './apiError.js';

const cfWorkerLimitHtml = `<!DOCTYPE html><html><head><title>Worker exceeded resource limits | qbank.junpgle.dev | Cloudflare</title></head><body><h2>Worker exceeded resource limits</h2></body></html>`;

test('仅 429 被判定为 API 限额错误，Cloudflare 1102 HTML 不触发每日限额', () => {
  assert.equal(isApiLimitError({status: 429, message: '请求过于频繁'}), true);
  const gateway = normalizeNonJsonError(503, cfWorkerLimitHtml);
  assert.equal(isApiLimitError(gateway), false);
  assert.equal(isApiLimitError(new Error('Worker exceeded resource limits')), false);
  assert.equal(isApiLimitError(null), false);
});

test('Cloudflare 1102 错误页转换为可重试的友好提示且不暴露整页 HTML', () => {
  const error = normalizeNonJsonError(503, cfWorkerLimitHtml);
  assert.equal(error.status, 503);
  assert.equal(error.code, 'WORKER_RESOURCE_LIMIT');
  assert.equal(error.retryable, true);
  assert.match(error.message, /Cloudflare Worker 资源上限/);
  assert.doesNotMatch(error.message, /<!DOCTYPE|<html/i);
  assert.doesNotMatch(error.message.toLowerCase(), /limit/);
});

test('其他 5xx HTML 错误同样折叠为可读提示，非 5xx 保留状态码与截断文本', () => {
  const serverError = normalizeNonJsonError(502, '<html><body>Bad gateway</body></html>');
  assert.equal(serverError.code, 'UPSTREAM_ERROR_RESPONSE');
  assert.equal(serverError.retryable, true);
  assert.match(serverError.message, /服务器暂时不可用（HTTP 502）/);
  const notFound = normalizeNonJsonError(404, `<html>${'x'.repeat(400)}</html>`);
  assert.equal(notFound.code, 'NON_JSON_ERROR_RESPONSE');
  assert.ok(notFound.message.length < 220);
  assert.match(notFound.message, /^\[404\]/);
});

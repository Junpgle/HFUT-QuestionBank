// 统一的 API 错误识别工具：
// Cloudflare 1102（Worker exceeded resource limits）等网关 HTML 错误页里也可能出现 "limit"，
// 属于临时故障而不是账号当日额度用尽；只有后端明确返回 429 才进入限额提示。
export function isApiLimitError(error) {
  return Boolean(error) && Number(error.status) === 429;
}

export function normalizeNonJsonError(status, responseText) {
  const text = String(responseText || '');
  if (/worker exceeded resource limits/i.test(text)) {
    const error = new Error('服务器繁忙（Cloudflare Worker 资源上限），请求未完成，请稍后重试。');
    error.status = status;
    error.code = 'WORKER_RESOURCE_LIMIT';
    error.retryable = true;
    return error;
  }
  if (Number(status) >= 500) {
    const error = new Error(`服务器暂时不可用（HTTP ${status}），请稍后重试。`);
    error.status = status;
    error.code = 'UPSTREAM_ERROR_RESPONSE';
    error.retryable = true;
    return error;
  }
  const error = new Error(`[${status}] ${text.slice(0, 200) || '服务器路径不存在'}`);
  error.status = status;
  error.code = 'NON_JSON_ERROR_RESPONSE';
  return error;
}

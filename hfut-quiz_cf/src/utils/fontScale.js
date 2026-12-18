export const FONT_SCALE_STORAGE_KEY = 'app_font_scale_percent';
export const FONT_SCALE_CHANGED_EVENT = 'app_font_scale_changed';
export const DEFAULT_FONT_SCALE_PERCENT = 100;
export const MIN_FONT_SCALE_PERCENT = 50;
export const MAX_FONT_SCALE_PERCENT = 150;

/**
 * 将输入字号百分比归一化并限制在 50–150 之间，非法或空值回退为 100。
 */
export function clampFontScalePercent(value) {
  if (value === null || value === undefined || value === '') {
    return DEFAULT_FONT_SCALE_PERCENT;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return DEFAULT_FONT_SCALE_PERCENT;
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return DEFAULT_FONT_SCALE_PERCENT;
  }
  return Math.min(MAX_FONT_SCALE_PERCENT, Math.max(MIN_FONT_SCALE_PERCENT, Math.round(num)));
}

/**
 * 从本地存储读取字号百分比，异常环境（如隐私模式）回退为默认值。
 */
export function getFontScalePercent(storage = globalThis.localStorage) {
  try {
    return clampFontScalePercent(storage?.getItem?.(FONT_SCALE_STORAGE_KEY));
  } catch {
    return DEFAULT_FONT_SCALE_PERCENT;
  }
}

/**
 * 将字号百分比转换为 CSS 变量 --qbank-font-scale 写入根节点。
 */
export function applyFontScalePercent(percent, root = globalThis.document?.documentElement) {
  const clamped = clampFontScalePercent(percent);
  root?.style?.setProperty?.('--qbank-font-scale', String(clamped / 100));
  return clamped;
}

/**
 * 持久化字号百分比、应用到页面并派发全局同步事件。
 */
export function setFontScalePercent(
  percent,
  {
    storage = globalThis.localStorage,
    root = globalThis.document?.documentElement,
    target = globalThis.window,
  } = {},
) {
  const clamped = clampFontScalePercent(percent);
  try {
    storage?.setItem?.(FONT_SCALE_STORAGE_KEY, String(clamped));
  } catch {
    /* 隐私模式或存储受限时忽略持久化失败 */
  }
  applyFontScalePercent(clamped, root);
  if (typeof target?.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    target.dispatchEvent(new CustomEvent(FONT_SCALE_CHANGED_EVENT, { detail: clamped }));
  }
  return clamped;
}

/**
 * 恢复默认字号（100%）。
 */
export function resetFontScalePercent(options) {
  return setFontScalePercent(DEFAULT_FONT_SCALE_PERCENT, options);
}

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate, createTimeline, spring, stagger } from 'animejs';
import { motionAllowed, watchMotionEnvironment } from './studyMotion.js';

const CLEARABLE_PROPS = ['opacity', 'transform', 'transformOrigin', 'translate', 'scale', 'rotate'];

export const SPRING_GENTLE = () => spring({ bounce: 0.24, duration: 540 });
export const SPRING_SNAPPY = () => spring({ bounce: 0.32, duration: 440 });
export const SPRING_POP = () => spring({ bounce: 0.44, duration: 460 });

function hasDom() {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

const VT_ROOT_CLASSES = [
  'local-transition',
  'qbank-tab-transition',
  'qbank-nav-center-transition',
  'qbank-subject-transition',
  'theme-transition',
  'qbank-compare-transition',
  'qbank-dialog-transition',
];

export function isLocalTransitionActive() {
  if (!hasDom()) return false;
  if (document.activeViewTransition) return true;
  const classList = document.documentElement?.classList;
  if (!classList?.contains) return false;
  return VT_ROOT_CLASSES.some(cls => classList.contains(cls));
}

export function canRunAnime({ skipDuringVt = true } = {}) {
  if (!hasDom()) return false;
  if (!motionAllowed()) return false;
  if (skipDuringVt && isLocalTransitionActive()) return false;
  return true;
}

export function normalizeTargets(targets) {
  if (!targets) return [];
  if (typeof targets === 'string') {
    return hasDom() ? [...document.querySelectorAll(targets)] : [];
  }
  if (typeof targets[Symbol.iterator] === 'function') {
    return [...targets].filter(Boolean);
  }
  return [targets];
}

export function clearAnimeStyles(targets, props = CLEARABLE_PROPS) {
  for (const el of normalizeTargets(targets)) {
    const style = el?.style;
    if (!style) continue;
    for (const prop of props) {
      if (typeof style.removeProperty === 'function') {
        const cssProp = prop.replace(/[A-Z]/g, ch => '-' + ch.toLowerCase());
        style.removeProperty(cssProp);
      } else {
        style[prop] = '';
      }
    }
  }
}

function stopAnimation(anim, targets, clearProps) {
  if (anim) {
    try {
      if (typeof anim.cancel === 'function') anim.cancel();
      else if (typeof anim.pause === 'function') anim.pause();
    } catch {
      // 取消已完成的动画不影响业务状态。
    }
  }
  if (clearProps) clearAnimeStyles(targets);
}

/**
 * anime.js v5 安全包装器：
 * - 自动遵守 prefers-reduced-motion 与 View Transition 避让
 * - 完成后及清理时移除临时内联 transform/opacity，避免影响 hover 与 View Transitions
 */
export function runAnime(targets, params, { clearProps = true, skipDuringVt = true } = {}) {
  const list = normalizeTargets(targets);
  if (!list.length || !canRunAnime({ skipDuringVt })) return () => {};

  const userComplete = params?.onComplete;
  let cleaned = false;
  let anim = null;
  let stopWatch = () => {};

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    stopWatch();
    stopAnimation(anim, list, clearProps);
  };

  try {
    anim = animate(list, {
      ...params,
      onComplete: self => {
        if (clearProps) clearAnimeStyles(list);
        userComplete?.(self);
      },
    });
  } catch {
    clearAnimeStyles(list);
    return () => {};
  }

  stopWatch = watchMotionEnvironment(cleanup);
  return cleanup;
}

/**
 * 列表/卡片物理弹簧错峰入场：
 * - 使用 useLayoutEffect 在首帧绘制前设置初始态，避免先闪现再重播
 * - View Transition 进行中时直接跳过，避免过渡结束后二次闪动
 * - 支持 once: true（找到目标或因过渡跳过后不再重复触发）
 */
export function useAnimeStaggerEntrance(
  deps,
  {
    selector = ':scope > *',
    y = 14,
    scale = 0.98,
    duration = 320,
    staggerMs = 32,
    maxItems = 10,
    ease = 'outQuart',
    enabled = true,
    skipDuringVt = true,
    skipInitial = false,
    once = false,
  } = {},
) {
  const ref = useRef(null);
  const mountedRef = useRef(false);
  const hasPlayedRef = useRef(false);

  useLayoutEffect(() => {
    const isInitial = !mountedRef.current;
    mountedRef.current = true;
    if (skipInitial && isInitial) return undefined;
    if (once && hasPlayedRef.current) return undefined;
    if (!enabled || !ref.current || !hasDom() || !motionAllowed()) return undefined;
    if (skipDuringVt && isLocalTransitionActive()) {
      if (once) hasPlayedRef.current = true;
      return undefined;
    }

    const items = [...ref.current.querySelectorAll(selector)].slice(0, maxItems);
    if (!items.length) return undefined;
    if (once) hasPlayedRef.current = true;

    const params = {
      opacity: [0, 1],
      translateY: [y, 0],
      scale: [scale, 1],
      delay: stagger(staggerMs),
      ease,
    };
    if (duration != null) params.duration = duration;
    return runAnime(items, params, { clearProps: true, skipDuringVt: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return ref;
}

/**
 * 进度条/柱状图纯合成层弹性展开动效（scaleX / scaleY），结束后清除临时内联样式。
 */
export function useAnimeBarReveal(
  deps,
  {
    selector,
    axis = 'x',
    duration = 580,
    staggerMs = 36,
    maxItems = 32,
    ease = 'outBack(1.15)',
    enabled = true,
    skipDuringVt = true,
    once = false,
  } = {},
) {
  const ref = useRef(null);
  const hasPlayedRef = useRef(false);

  useLayoutEffect(() => {
    if (once && hasPlayedRef.current) return undefined;
    if (!enabled || !ref.current || !selector || !hasDom() || !motionAllowed()) return undefined;
    if (skipDuringVt && isLocalTransitionActive()) {
      if (once) hasPlayedRef.current = true;
      return undefined;
    }

    const items = [...ref.current.querySelectorAll(selector)].slice(0, maxItems);
    if (!items.length) return undefined;
    if (once) hasPlayedRef.current = true;

    const origin = axis === 'y' ? 'bottom center' : 'left center';
    for (const el of items) {
      if (el?.style) el.style.transformOrigin = origin;
    }

    const scaleProp = axis === 'y' ? { scaleY: [0, 1] } : { scaleX: [0, 1] };
    return runAnime(
      items,
      {
        ...scaleProp,
        duration,
        delay: stagger(staggerMs),
        ease,
      },
      { clearProps: true, skipDuringVt: false },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return ref;
}

/**
 * 单元素物理弹簧微弹反馈（如答对选项、收藏星标、图标点击）。
 */
export function triggerMicroPop(el, { scale = [0.92, 1], rotate, duration, ease } = {}) {
  if (!el || !canRunAnime({ skipDuringVt: false })) return () => {};
  const params = {
    scale,
    ease: ease || SPRING_POP(),
  };
  if (rotate !== undefined) params.rotate = rotate;
  if (duration != null) params.duration = duration;
  return runAnime(el, params, { clearProps: true, skipDuringVt: false });
}

/**
 * 轻量庆祝粒子爆散（答对、收藏、添加题库、完成练习等正反馈）。
 * 使用固定定位 pointer-events: none 容器，结束后自动移除 DOM，零残留。
 */
export function triggerCelebrateBurst(
  anchorEl,
  {
    count = 8,
    radius = 34,
    colors = ['#10b981', '#3b82f6', '#f59e0b', '#38bdf8'],
    duration = 520,
  } = {},
) {
  if (!anchorEl || !canRunAnime({ skipDuringVt: false }) || typeof anchorEl.getBoundingClientRect !== 'function' || !document.body) {
    return () => {};
  }

  const rect = anchorEl.getBoundingClientRect();
  if (!rect.width && !rect.height) return () => {};

  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  const container = document.createElement('div');
  container.setAttribute('aria-hidden', 'true');
  Object.assign(container.style, {
    position: 'fixed',
    left: `${cx}px`,
    top: `${cy}px`,
    width: '0px',
    height: '0px',
    pointerEvents: 'none',
    zIndex: '9999',
  });

  const dots = [];
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    const size = i % 2 === 0 ? 7 : 5;
    Object.assign(dot.style, {
      position: 'absolute',
      left: `${-size / 2}px`,
      top: `${-size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '9999px',
      backgroundColor: colors[i % colors.length],
      willChange: 'transform, opacity',
    });
    container.appendChild(dot);
    dots.push(dot);
  }

  document.body.appendChild(container);

  let cleaned = false;
  let anim = null;
  let stopWatch = () => {};

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    stopWatch();
    try {
      anim?.cancel?.();
    } catch {
      // ignore
    }
    container.remove();
  };

  try {
    const step = (Math.PI * 2) / count;
    const baseAngle = -Math.PI / 2;
    anim = animate(dots, {
      translateX: (_, i) => Math.cos(baseAngle + i * step + (i % 2 === 0 ? 0.12 : -0.1)) * (radius * (i % 2 === 0 ? 1.05 : 0.78)),
      translateY: (_, i) => Math.sin(baseAngle + i * step + (i % 2 === 0 ? 0.12 : -0.1)) * (radius * (i % 2 === 0 ? 1.05 : 0.78)),
      scale: [1.15, 0],
      opacity: [1, 0],
      duration,
      ease: 'outExpo',
      onComplete: cleanup,
    });
  } catch {
    cleanup();
    return () => {};
  }

  stopWatch = watchMotionEnvironment(cleanup);
  return cleanup;
}

/**
 * 数字平滑滚动计数（默认在 View Transition 期间跳过，避免干扰转场）。
 */
export function useAnimeCountUp(value, { duration = 680, skipDuringVt = true } = {}) {
  const numeric = typeof value === 'number' && Number.isFinite(value);
  const [display, setDisplay] = useState(() => (numeric && canRunAnime({ skipDuringVt }) ? 0 : value));
  const lastRef = useRef(numeric && canRunAnime({ skipDuringVt }) ? 0 : value);

  useEffect(() => {
    if (!numeric || !canRunAnime({ skipDuringVt })) {
      lastRef.current = value;
      return undefined;
    }
    const from = typeof lastRef.current === 'number' && Number.isFinite(lastRef.current) ? lastRef.current : 0;
    if (from === value) return undefined;

    const state = { val: from };
    const anim = animate(state, {
      val: value,
      duration,
      ease: 'outExpo',
      onUpdate: () => {
        const rounded = Math.round(state.val);
        lastRef.current = rounded;
        setDisplay(prev => (prev === rounded ? prev : rounded));
      },
      onComplete: () => {
        lastRef.current = value;
        setDisplay(value);
      },
    });
    const stop = watchMotionEnvironment(() => {
      try { anim?.cancel?.(); } catch { /* ignore */ }
      lastRef.current = value;
      setDisplay(value);
    });
    return () => {
      stop();
      try { anim?.cancel?.(); } catch { /* ignore */ }
    };
  }, [value, numeric, duration, skipDuringVt]);

  return numeric && !canRunAnime({ skipDuringVt }) ? value : display;
}

/**
 * 零重渲染数字滚动计数：直接更新元素 textContent，隐藏元素与（按需）View Transition 期间自动跳过。
 */
export function useAnimeCountUpRef(value, { format = v => String(v), duration = 950, skipDuringVt = true } = {}) {
  const ref = useRef(null);
  const lastRef = useRef(0);
  const formatRef = useRef(format);
  useLayoutEffect(() => {
    formatRef.current = format;
  }, [format]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const numeric = typeof value === 'number' && Number.isFinite(value);
    if (!numeric) {
      el.textContent = formatRef.current(value);
      return undefined;
    }
    const hidden = typeof el.getClientRects === 'function' ? el.getClientRects().length === 0 : el.offsetParent === null;
    if (!canRunAnime({ skipDuringVt }) || hidden) {
      lastRef.current = value;
      el.textContent = formatRef.current(value);
      return undefined;
    }
    const from = Number.isFinite(lastRef.current) ? lastRef.current : 0;
    if (from === value) {
      el.textContent = formatRef.current(value);
      return undefined;
    }

    const state = { val: from };
    el.textContent = formatRef.current(Math.round(from));
    let anim = null;
    let stop = () => {};
    let frame = window.requestAnimationFrame(() => {
      frame = 0;
      if (!ref.current) return;
      anim = animate(state, {
        val: value,
        duration,
        ease: 'outCubic',
        onUpdate: () => {
          const rounded = Math.round(state.val);
          lastRef.current = rounded;
          el.textContent = formatRef.current(rounded);
        },
        onComplete: () => {
          lastRef.current = value;
          el.textContent = formatRef.current(value);
        },
      });
      stop = watchMotionEnvironment(() => {
        try { anim?.cancel?.(); } catch { /* ignore */ }
        lastRef.current = value;
        el.textContent = formatRef.current(value);
      });
    });

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      stop();
      try { anim?.cancel?.(); } catch { /* ignore */ }
    };
  }, [value, duration, skipDuringVt]);

  return ref;
}

/**
 * 保留导出以兼容旧调用点；卡片悬停微浮已改由纯 CSS 处理，避免高频 JS RAF 开销。
 */
export function createCardHoverHandlers() {
  return {};
}

/**
 * 练习完成弹窗物理弹簧时间轴编排（圆环爆散 → 标题 → 指标卡片 → 主按钮）。
 */
export function animateCompletionTimeline(dialogEl) {
  if (!dialogEl || !canRunAnime({ skipDuringVt: false })) return () => {};

  const ring = dialogEl.querySelector('[data-anime-completion-ring]');
  const header = [...dialogEl.querySelectorAll('[data-anime-completion-header]')];
  const metrics = [...dialogEl.querySelectorAll('[data-anime-completion-metric]')];
  const action = dialogEl.querySelector('[data-anime-completion-action]');
  const allTargets = [ring, ...header, ...metrics, action].filter(Boolean);
  if (!allTargets.length) return () => {};

  let cleaned = false;
  let timeline = null;
  let stopWatch = () => {};
  let stopBurst = () => {};

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    stopWatch();
    stopBurst();
    stopAnimation(timeline, allTargets, true);
  };

  try {
    timeline = createTimeline({
      defaults: { ease: SPRING_GENTLE() },
      onComplete: () => clearAnimeStyles(allTargets),
    });
    if (ring) {
      timeline.add(ring, { scale: [0.65, 1], opacity: [0, 1], ease: SPRING_POP() }, 0);
      stopBurst = triggerCelebrateBurst(ring, { count: 12, radius: 48 });
    }
    if (header.length) {
      timeline.add(header, { translateY: [16, 0], opacity: [0, 1], delay: stagger(55) }, 90);
    }
    if (metrics.length) {
      timeline.add(metrics, { translateY: [18, 0], scale: [0.92, 1], opacity: [0, 1], delay: stagger(65), ease: SPRING_SNAPPY() }, 160);
    }
    if (action) {
      timeline.add(action, { translateY: [14, 0], scale: [0.96, 1], opacity: [0, 1], ease: SPRING_SNAPPY() }, 260);
    }
  } catch {
    clearAnimeStyles(allTargets);
    return () => {};
  }

  stopWatch = watchMotionEnvironment(cleanup);
  return cleanup;
}

/**
 * 通用时间轴安全包装器（供 Hero 首屏等编排场景复用）。
 */
export function runAnimeTimeline(buildTimeline, targets, { clearProps = true, skipDuringVt = true } = {}) {
  const list = normalizeTargets(targets);
  if (!list.length || !canRunAnime({ skipDuringVt })) return () => {};

  let cleaned = false;
  let timeline = null;
  let stopWatch = () => {};

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    stopWatch();
    stopAnimation(timeline, list, clearProps);
  };

  try {
    timeline = createTimeline({
      defaults: { ease: SPRING_GENTLE() },
      onComplete: () => {
        if (clearProps) clearAnimeStyles(list);
      },
    });
    buildTimeline(timeline);
  } catch {
    clearAnimeStyles(list);
    return () => {};
  }

  stopWatch = watchMotionEnvironment(cleanup);
  return cleanup;
}

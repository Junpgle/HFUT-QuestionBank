import { useEffect, useRef, useState } from 'react';
import { Check, Clock, Minus, Monitor, Moon, Plus, Sun, Type } from 'lucide-react';
import {
  DEFAULT_FONT_SCALE_PERCENT,
  MAX_FONT_SCALE_PERCENT,
  MIN_FONT_SCALE_PERCENT,
} from '../../utils/fontScale.js';
import { ICON_BUTTON, buttonClasses, cn } from './styles.js';
import { useViewportMenuStyle } from './useViewportMenuStyle.js';

export function Button({ variant = 'secondary', size = 'md', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      {...props}
    />
  );
}

// label 同时作为无障碍名称与悬停提示。
export function IconButton({ label, className = '', type = 'button', children, ...props }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(ICON_BUTTON, className)}
      {...props}
    >
      {children}
    </button>
  );
}

const THEME_OPTIONS = [
  {value: 'system', label: '跟随系统', hint: '与设备外观一致', Icon: Monitor},
  {value: 'light', label: '极简日间', hint: '始终使用浅色', Icon: Sun},
  {value: 'dark', label: '护眼夜间', hint: '始终使用深色', Icon: Moon},
  {value: 'auto', label: '自动切换', hint: '18:00–06:00 夜间', Icon: Clock},
];

// 外观菜单：触发按钮显示当前主题图标，展开后可切换主题模式并无级调节全站字号。
// 弹层自身尺寸与字号使用 px 固定，避免 50%–150% 缩放时滑块在指针下漂移或变得不可读。
export function ThemeToggleButton({
  mode,
  onChange,
  fontScale = DEFAULT_FONT_SCALE_PERCENT,
  onFontScaleChange,
  onFontScaleReset,
  compact = false,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuStyle = useViewportMenuStyle({ open, rootRef, menuRef, preferredAlign: compact ? 'left' : 'right' });
  const current = THEME_OPTIONS.find(option => option.value === mode) || THEME_OPTIONS[0];
  const CurrentIcon = current.Icon;
  const triggerTitle = fontScale === DEFAULT_FONT_SCALE_PERCENT
    ? `外观：${current.label}`
    : `外观：${current.label} · 字号 ${fontScale}%`;
  // 点菜单以外的地方或按 Esc 收起，Esc 后把焦点还给触发按钮。
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = event => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const onKeyDown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? 'theme-menu' : undefined}
        title={triggerTitle}
        onClick={() => setOpen(value => !value)}
        className={cn(
          compact
            ? cn(
                'qb-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-sm outline-none transition-all focus-visible:ring-2 focus-visible:ring-blue-500/60',
                open
                  ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/40 dark:hover:text-blue-300',
              )
            : cn(
                'qb-press inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60',
                open
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-900/[.06] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white',
              ),
        )}
      >
        <CurrentIcon size={compact ? 16 : 18} aria-hidden="true" />
        <span className="sr-only">{triggerTitle}</span>
      </button>
      {open && (
        <div
          ref={menuRef}
          id="theme-menu"
          role="dialog"
          aria-label="外观设置"
          style={menuStyle}
          className="app-menu absolute top-full z-[80] mt-[8px] w-[248px] max-w-[calc(100vw-24px)] rounded-[16px] border border-slate-200/80 bg-white/95 p-[6px] shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95"
        >
          <div role="radiogroup" aria-label="主题模式">
            {THEME_OPTIONS.map(({value, label, hint, Icon}) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={value === mode}
                onClick={() => { setOpen(false); if (value !== mode) onChange(value); }}
                className={cn(
                  'qb-press flex min-h-[40px] w-full items-center gap-[10px] rounded-[8px] px-[10px] text-left text-[14px] leading-[20px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60',
                  value === mode ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300' : 'text-slate-700 hover:bg-slate-900/[.05] dark:text-slate-200 dark:hover:bg-white/10',
                )}
              >
                <Icon size={16} aria-hidden="true" className="shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{label}</span>
                  <span className="block text-[12px] leading-[16px] font-normal text-slate-500 dark:text-slate-400">{hint}</span>
                </span>
                {value === mode && <Check size={16} aria-hidden="true" className="shrink-0 text-blue-600 dark:text-blue-400" />}
              </button>
            ))}
          </div>
          {typeof onFontScaleChange === 'function' && (
            <>
              <div className="my-[6px] border-t border-slate-200/80 dark:border-slate-700/80" />
              <div role="group" aria-label="字体大小" className="px-[8px] py-[6px]">
                <div className="mb-[8px] flex items-center justify-between gap-[6px]">
                  <span className="inline-flex items-center gap-[6px] text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                    <Type size={15} aria-hidden="true" className="shrink-0 text-slate-500 dark:text-slate-400" />
                    <span>字体大小</span>
                  </span>
                  <div className="flex items-center gap-[6px]">
                    <span className="rounded-[6px] bg-slate-100 px-[6px] py-[2px] text-[12px] font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {fontScale}%
                    </span>
                    <button
                      type="button"
                      disabled={fontScale === DEFAULT_FONT_SCALE_PERCENT}
                      onClick={() => onFontScaleReset?.()}
                      className="rounded-[6px] px-[6px] py-[2px] text-[12px] font-medium text-blue-600 transition-colors hover:bg-blue-50 disabled:cursor-default disabled:text-slate-400 disabled:hover:bg-transparent dark:text-blue-400 dark:hover:bg-blue-500/15 dark:disabled:text-slate-500"
                    >
                      重置
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-[6px]">
                  <button
                    type="button"
                    aria-label="减小字体"
                    disabled={fontScale <= MIN_FONT_SCALE_PERCENT}
                    onClick={() => onFontScaleChange(Math.max(MIN_FONT_SCALE_PERCENT, fontScale - 5))}
                    className="qb-press inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[7px] border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Minus size={13} aria-hidden="true" />
                  </button>
                  <input
                    type="range"
                    min={MIN_FONT_SCALE_PERCENT}
                    max={MAX_FONT_SCALE_PERCENT}
                    step={1}
                    value={fontScale}
                    aria-label="全站字体大小百分比"
                    aria-valuetext={`${fontScale}%`}
                    onChange={event => onFontScaleChange(Number(event.target.value))}
                    className="qbank-font-slider min-w-0 flex-1"
                  />
                  <button
                    type="button"
                    aria-label="增大字体"
                    disabled={fontScale >= MAX_FONT_SCALE_PERCENT}
                    onClick={() => onFontScaleChange(Math.min(MAX_FONT_SCALE_PERCENT, fontScale + 5))}
                    className="qb-press inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[7px] border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Plus size={13} aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-[4px] flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                  <span>{MIN_FONT_SCALE_PERCENT}%</span>
                  <button
                    type="button"
                    onClick={() => onFontScaleReset?.()}
                    className="rounded px-[4px] py-[1px] transition-colors hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    默认
                  </button>
                  <span>{MAX_FONT_SCALE_PERCENT}%</span>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

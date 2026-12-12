import { useEffect, useRef, useState } from 'react';
import { Check, Clock, Monitor, Moon, Sun } from 'lucide-react';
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

// 主题菜单：触发按钮显示当前主题的图标与名称，展开后选择模式，当前模式打勾。
export function ThemeToggleButton({ mode, onChange, compact = false }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuStyle = useViewportMenuStyle({ open, rootRef, menuRef, preferredAlign: compact ? 'left' : 'right' });
  const current = THEME_OPTIONS.find(option => option.value === mode) || THEME_OPTIONS[0];
  const CurrentIcon = current.Icon;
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
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? 'theme-menu' : undefined}
        title={`主题：${current.label}`}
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
        <span className="sr-only">{current.label}</span>
      </button>
      {open && (
        <div ref={menuRef} id="theme-menu" role="menu" aria-label="主题" style={menuStyle} className="app-menu absolute top-full z-[80] mt-2 w-48 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95">
          {THEME_OPTIONS.map(({value, label, hint, Icon}) => (
            <button
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={value === mode}
              onClick={() => { setOpen(false); if (value !== mode) onChange(value); }}
              className={cn(
                'qb-press flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60',
                value === mode ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300' : 'text-slate-700 hover:bg-slate-900/[.05] dark:text-slate-200 dark:hover:bg-white/10',
              )}
            >
              <Icon size={16} aria-hidden="true" className="shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{label}</span>
                <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">{hint}</span>
              </span>
              {value === mode && <Check size={16} aria-hidden="true" className="shrink-0 text-blue-600 dark:text-blue-400" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

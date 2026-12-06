import { Clock, Monitor, Moon, Sun } from 'lucide-react';
import { ICON_BUTTON, THEME_CYCLE, THEME_TITLES, buttonClasses, cn } from './styles.js';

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

export function ThemeToggleButton({ mode, onChange }) {
  const Icon = mode === 'light' ? Sun : mode === 'dark' ? Moon : mode === 'auto' ? Clock : Monitor;
  return (
    <IconButton label={THEME_TITLES[mode] || THEME_TITLES.system} onClick={() => onChange(THEME_CYCLE[mode] || 'system')}>
      <Icon size={18} aria-hidden="true" />
    </IconButton>
  );
}

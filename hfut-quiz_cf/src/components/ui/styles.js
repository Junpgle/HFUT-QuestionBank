// 共享的样式工具与常量。单独放一个非组件文件，保证按钮组件文件仍然只导出组件。
export function cn(...parts) {
  return parts.filter(Boolean).join(' ');
}

// 四态循环与原有顺序一致：跟随系统 → 极简日间 → 护眼夜间 → 自动切换。
export const THEME_CYCLE = { system: 'light', light: 'dark', dark: 'auto', auto: 'system' };

export const THEME_TITLES = {
  light: '主题: 极简日间 (点击切换)',
  dark: '主题: 护眼夜间 (点击切换)',
  auto: '主题: 自动切换 (18:00-06:00夜间, 点击切换)',
  system: '主题: 跟随系统 (点击切换)',
};

// 按压即反馈；主按钮在明暗两种主题下都用 blue-600 保证白字对比度不低于 4.5:1。
const BUTTON_BASE = 'qb-press inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-slate-950';

const BUTTON_VARIANTS = {
  primary: 'bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-600 dark:text-white dark:hover:bg-blue-500',
  tinted: 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25',
  secondary: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
  ghost: 'text-slate-600 hover:bg-slate-900/[.06] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white',
  danger: 'bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500',
};

const BUTTON_SIZES = {
  sm: 'min-h-8 px-3 text-[13px] [&_svg]:size-4',
  md: 'min-h-10 px-4 text-sm [@media(pointer:coarse)]:min-h-11 [&_svg]:size-4',
  lg: 'min-h-12 px-6 text-base [@media(pointer:coarse)]:min-h-12 [&_svg]:size-5',
};

// 需要按钮外观的链接（如提醒条里的操作）复用同一组类名。
export function buttonClasses(variant = 'secondary', size = 'md', className = '') {
  return cn(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className);
}

// 图标按钮：40×40，触屏 44×44。FullscreenButton 不接受 children 之外的封装，直接复用这段类名。
export const ICON_BUTTON = 'qb-press inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 outline-none transition-colors hover:bg-slate-900/[.06] hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/60 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11';

// 分段控件：灰色轨道 + 白色滑块。单独导出，便于需要自定义内容的分组（如自动掌握阈值）复用同一外观。
export const SEGMENT_TRACK = 'flex min-w-0 items-center gap-1 rounded-xl bg-slate-900/[.05] p-1 dark:bg-white/[.08]';

export function segmentedItem(active, className = '') {
  return cn(
    'qb-press inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 [@media(pointer:coarse)]:min-h-10',
    active
      ? 'bg-white text-blue-600 shadow-card dark:bg-slate-800 dark:text-blue-400'
      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white',
    className,
  );
}

// 表单字段：标题与下拉框的统一外观（下拉箭头见 index.css 的 .qb-select）。
export const FIELD_LABEL = 'mb-2 block text-[13px] font-medium text-slate-600 dark:text-slate-400';

export const SELECT_CLASS = 'qb-select h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-[15px] font-medium text-slate-800 outline-none transition-colors hover:bg-slate-100 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-900';

// 文本输入框：高度 48px，焦点时用描边 + 柔和光环提示。
export const INPUT_CLASS = 'h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-[15px] text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500';

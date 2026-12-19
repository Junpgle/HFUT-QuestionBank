import { ArrowUpRight, BookOpen, Coffee, MessageSquarePlus } from 'lucide-react';
import { PrivacyLinks } from '../PrivacyLinks.jsx';
import { cn } from '../ui/styles.js';

// 全站统一页脚链接：四个页面用的是同一组内容，以「关于」页为准。
const DEFAULT_LINKS = [
  { label: '产品介绍', href: '#/introduce' },
  { label: '关于 Qbank', href: '#/about' },
  { label: 'GitHub 仓库', href: 'https://github.com/Junpgle/HFUT-QuestionBank', external: true, icon: <ArrowUpRight size={14} aria-hidden="true" /> },
  { label: '使用指南', href: 'https://github.com/Junpgle/HFUT-QuestionBank/blob/main/docs/usage.md', external: true, icon: <ArrowUpRight size={14} aria-hidden="true" /> },
  { label: '更新日志', href: 'https://github.com/Junpgle/HFUT-QuestionBank/blob/main/hfut-quiz_cf/CHANGELOG.md', external: true, icon: <ArrowUpRight size={14} aria-hidden="true" /> },
];

const FOOTER_LINK = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-[0.8125rem] font-medium text-slate-600 outline-none transition-colors hover:bg-slate-900/[.05] hover:text-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-blue-300';

// 全站页脚：品牌信息 + 链接。个别页面（如产品介绍）可通过 props 换成自己的品牌文案、链接与小标题。
export function SiteFooter({ links = DEFAULT_LINKS, account = true, linksTitle, brandTitle = 'Qbank · 合工大综合刷题系统', brandSubtitle = '非官方开源项目', note, onOpenDonation, onOpenFeedback }) {
  return (
    <footer className="mt-auto border-t border-slate-200/80 pb-[max(1.5rem,var(--qbank-safe-bottom))] pt-8 dark:border-slate-800/80">
      <div className="app-container flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
            <BookOpen size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{brandTitle}</p>
            <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{brandSubtitle}</p>
            {note && <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{note}</p>}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-1 sm:items-end">
          {linksTitle && <p className="mb-1 text-sm font-bold text-slate-800 dark:text-slate-100">{linksTitle}</p>}
          {(links.length > 0 || onOpenDonation || onOpenFeedback) && <nav aria-label="页脚链接" className="flex flex-wrap gap-x-1 gap-y-0">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noopener noreferrer' : undefined}
                className={cn(FOOTER_LINK, link.className)}
              >
                {link.label}
                {link.icon}
              </a>
            ))}
            {onOpenFeedback && (
              <button type="button" onClick={onOpenFeedback} className={cn(FOOTER_LINK, 'text-blue-700 hover:text-blue-800 dark:text-blue-300 dark:hover:text-blue-200')}>
                <MessageSquarePlus size={14} aria-hidden="true" />
                问题反馈
              </button>
            )}
            {onOpenDonation && (
              <button type="button" onClick={onOpenDonation} className={cn(FOOTER_LINK, 'text-amber-700 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200')}>
                <Coffee size={14} aria-hidden="true" />
                请我喝咖啡
              </button>
            )}
          </nav>}
          <PrivacyLinks account={account} className="justify-start sm:justify-end" />
        </div>
      </div>
    </footer>
  );
}

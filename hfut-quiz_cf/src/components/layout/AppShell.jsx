import { SiteFooter } from './SiteFooter';

/**
 * 应用外壳：导航栏 + 页面内容 + 页脚。
 * 不渲染 <main>，由各页面自己提供，避免同一文档出现多个 main。
 */
export function AppShell({ nav, footer = true, footerLinks, footerAccount = true, children }) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      {nav}
      {children}
      {footer && <SiteFooter links={footerLinks} account={footerAccount} />}
    </div>
  );
}

import { SiteFooter } from './SiteFooter';
import { BackToTop } from './BackToTop.jsx';
import { useScrollReveal } from './useScrollReveal.js';

/**
 * 应用外壳：导航栏 + 页面内容 + 页脚。
 * 不渲染 <main>，由各页面自己提供，避免同一文档出现多个 main。
 * 页面滚动后右下角出现「回到顶部」。
 */
export function AppShell({ nav, footer = true, footerLinks, footerAccount = true, children }) {
  // 标题、卡片、列表块滚动进入视口时浮出。
  useScrollReveal();
  return (
    <div className="qbank-scroll-fade flex min-h-screen w-full flex-col">
      {nav}
      {children}
      {footer && <SiteFooter links={footerLinks} account={footerAccount} />}
      <BackToTop />
    </div>
  );
}

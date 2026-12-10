import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// 公告允许 Markdown，但不启用 rehype-raw：D1 内容中的 HTML 不会被当作 DOM 执行。
const components = {
  h1: ({ children }) => <h3 className="my-2 text-base font-bold leading-6 first:mt-0">{children}</h3>,
  h2: ({ children }) => <h3 className="my-2 text-sm font-bold leading-6 first:mt-0">{children}</h3>,
  h3: ({ children }) => <h4 className="my-2 text-sm font-semibold leading-6 first:mt-0">{children}</h4>,
  h4: ({ children }) => <h4 className="my-2 text-sm font-semibold leading-6 first:mt-0">{children}</h4>,
  p: ({ children }) => <p className="my-1.5 first:mt-0 last:mb-0 break-words">{children}</p>,
  strong: ({ children }) => <strong className="font-bold">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  del: ({ children }) => <del className="line-through opacity-75">{children}</del>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5 marker:opacity-70">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5 marker:opacity-70">{children}</ol>,
  li: ({ children }) => <li className="pl-0.5">{children}</li>,
  a: ({ href, children, title }) => (
    <a href={href} title={title} target="_blank" rel="noopener noreferrer" className="font-medium underline underline-offset-2 break-all">
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-2 border-current/30 pl-3 italic opacity-90">{children}</blockquote>
  ),
  hr: () => <hr className="my-3 border-current/20"/>,
  code: ({ className, children }) => (
    <code className={className || "rounded bg-black/5 px-1 py-0.5 font-mono text-[0.9em] dark:bg-white/10"}>
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="my-2 overflow-x-auto rounded-lg bg-slate-900/90 p-3 text-xs leading-5 text-slate-50">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="my-2 w-full overflow-x-auto rounded-lg border border-current/15">
      <table className="w-full min-w-max border-collapse text-left text-xs">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-black/5 dark:bg-white/5">{children}</thead>,
  th: ({ children }) => <th className="border-b border-current/15 px-3 py-2 font-semibold">{children}</th>,
  td: ({ children }) => <td className="border-b border-current/10 px-3 py-2 align-top">{children}</td>,
  input: ({ type, checked }) => type === 'checkbox'
    ? <input type="checkbox" checked={Boolean(checked)} readOnly disabled className="mr-1.5 align-middle"/>
    : null,
  img: () => null
};

export function AnnouncementMarkdown({ content, className = '' }) {
  const source = String(content || '').trim();
  if (!source) return null;

  return (
    <div className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {source}
      </ReactMarkdown>
    </div>
  );
}

import {DeferredText} from './DeferredText.jsx';
import { memoryKeywordClass } from './MemoryKeywordText';

const SIZE_CLASSES = {
  xs: 'text-xs',
  sm: 'text-sm',
  base: 'text-base',
  lg: 'text-lg',
};

export function Markdown({ content, size = 'sm', className = '', memoryKeywords }) {
  const components = {
    mark: ({node: _node,...props}) => <mark data-memory-keyword className={memoryKeywordClass} {...props}/>,
    h1: ({node: _node, ...props }) => <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100 mt-6 mb-4 border-b border-slate-100 dark:border-slate-800 pb-2" {...props} />,
    h2: ({node: _node, ...props }) => <h2 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-100 mt-5 mb-3" {...props} />,
    h3: ({node: _node, ...props }) => <h3 className="text-lg md:text-xl font-bold text-slate-800 dark:text-slate-200 mt-4 mb-2" {...props} />,
    h4: ({node: _node, ...props }) => <h4 className="text-base md:text-lg font-bold text-slate-700 dark:text-slate-200 mt-3 mb-2" {...props} />,
    p: ({node: _node, ...props }) => <p className="leading-7 text-slate-700 dark:text-slate-200 mb-4 break-words" {...props} />,
    strong: ({node: _node, ...props }) => <strong className="font-bold text-slate-900 dark:text-white" {...props} />,
    em: ({node: _node, ...props }) => <em className="italic text-slate-600 dark:text-slate-300" {...props} />,
    del: ({node: _node, ...props }) => <del className="line-through text-slate-400 dark:text-slate-500" {...props} />,
    hr: ({node: _node, ...props }) => <hr className="my-6 border-slate-200 dark:border-slate-700" {...props} />,
    blockquote: ({node: _node, ...props }) => <blockquote className="border-l-4 border-blue-400 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-slate-600 dark:text-slate-300 italic px-4 py-3 rounded-r-lg my-4" {...props} />,
    ul: ({node: _node, ...props }) => <ul className="list-disc pl-5 space-y-1.5 my-3 text-slate-700 dark:text-slate-200 marker:text-slate-400 dark:marker:text-slate-500" {...props} />,
    ol: ({node: _node, ...props }) => <ol className="list-decimal pl-5 space-y-1.5 my-3 text-slate-700 dark:text-slate-200 marker:text-slate-500 dark:marker:text-slate-400" {...props} />,
    li: ({node: _node, ...props }) => <li className="pl-1" {...props} />,
    a: ({node: _node, href, children, ...props }) => (
      <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:underline font-medium transition-colors break-all" {...props}>
        {children}
      </a>
    ),
    pre: ({node: _node, children }) => (
      <div className="relative my-4 rounded-xl overflow-hidden bg-slate-800 shadow-sm group">
        <div className="flex items-center justify-between px-4 py-2 bg-slate-900/50 border-b border-slate-700/50">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
          </div>
          <span className="text-xs text-slate-400 font-mono">Code</span>
        </div>
        <pre className="p-4 overflow-x-auto text-sm text-slate-50 font-mono leading-relaxed custom-scrollbar [&_code]:bg-transparent [&_code]:p-0 [&_code]:mx-0 [&_code]:border-0 [&_code]:text-inherit [&_code]:text-sm [&_code]:rounded-none">
          {children}
        </pre>
      </div>
    ),
    code: ({node: _node, className: codeClassName, children, ...props }) => {
      const isBlock = Boolean(codeClassName && /language-/.test(codeClassName)) || (typeof children === 'string' && children.includes('\n'));
      if (isBlock) {
        return <code className={codeClassName} {...props}>{children}</code>;
      }
      return <code className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-100 dark:bg-slate-800 text-pink-600 dark:text-pink-400 font-mono text-[0.9em] border border-slate-200 dark:border-slate-700" {...props}>{children}</code>;
    },
    table: ({node: _node, ...props }) => (
      <div className="my-6 w-full overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
        <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300" {...props} />
      </div>
    ),
    thead: ({node: _node, ...props }) => <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold uppercase tracking-wider text-xs" {...props} />,
    tbody: ({node: _node, ...props }) => <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900" {...props} />,
    tr: ({node: _node, ...props }) => <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors" {...props} />,
    th: ({node: _node, ...props }) => <th className="px-4 py-3 whitespace-nowrap" {...props} />,
    td: ({node: _node, ...props }) => <td className="px-4 py-3 whitespace-normal align-top" {...props} />,
    img: ({node: _node, src, alt, ...props }) => (
      <div className="my-5">
        <img src={src} alt={alt} referrerPolicy="no-referrer" className="max-w-full h-auto rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 mx-auto" loading="lazy" {...props} />
        {alt && <p className="text-center text-xs text-slate-400 dark:text-slate-500 mt-2">{alt}</p>}
      </div>
    ),
    input: ({node: _node, type, ...props }) => {
      if (type === 'checkbox') {
        return <input type="checkbox" className="mr-2 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 pointer-events-none" disabled {...props} />;
      }
      return <input type={type} {...props} />;
    },
  };

  return (
    <div className={`${SIZE_CLASSES[size] || 'text-sm'} max-w-none text-slate-800 dark:text-slate-200 ${className}`}>
      <DeferredText content={content} components={components} memoryKeywords={memoryKeywords}/>
    </div>
  );
}

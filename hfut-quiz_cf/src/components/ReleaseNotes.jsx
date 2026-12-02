import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { formatReleaseNotes, rehypeSafeReleaseNotes } from '../utils/releaseNotes.js';

const components = {
  a: ({node: _node, href, children, title}) => href
    ? <a href={href} title={title} target="_blank" rel="noopener noreferrer">{children}</a>
    : <span>{children}</span>,
  img: ({node: _node, src, alt, title}) => <img src={src} alt={alt || ''} title={title} loading="lazy" referrerPolicy="no-referrer" />,
  table: ({node: _node, children}) => <div className="my-2 max-w-full overflow-x-auto"><table>{children}</table></div>,
};

export function ReleaseNotes({content}) {
  return (
    <div className="min-w-0 break-words [overflow-wrap:anywhere] space-y-2 [&_h1]:text-base [&_h2]:text-base [&_h3]:text-sm [&_h4]:text-sm [&_h5]:text-sm [&_h6]:text-sm [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-semibold [&_h4]:font-semibold [&_h5]:font-semibold [&_h6]:font-semibold [&_h1]:text-slate-900 [&_h2]:text-slate-900 [&_h3]:text-slate-800 dark:[&_h1]:text-slate-100 dark:[&_h2]:text-slate-100 dark:[&_h3]:text-slate-200 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_li]:my-1 [&_li]:pl-0.5 [&_a]:text-blue-600 [&_a]:underline [&_a]:underline-offset-2 dark:[&_a]:text-blue-400 [&_a]:break-words [&_hr]:my-3 [&_hr]:border-slate-200 dark:[&_hr]:border-slate-700 [&_blockquote]:border-l-2 [&_blockquote]:border-blue-400 [&_blockquote]:pl-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-200/60 dark:[&_pre]:bg-slate-900/80 [&_pre]:p-2 [&_code]:font-mono [&_code]:text-xs [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg [&_table]:w-full [&_table]:text-xs [&_th]:border [&_td]:border [&_th]:border-slate-300 [&_td]:border-slate-300 dark:[&_th]:border-slate-600 dark:[&_td]:border-slate-600 [&_th]:p-2 [&_td]:p-2 [&_th]:font-semibold [&_summary]:cursor-pointer">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, rehypeSafeReleaseNotes]} components={components}>
        {formatReleaseNotes(content)}
      </ReactMarkdown>
    </div>
  );
}

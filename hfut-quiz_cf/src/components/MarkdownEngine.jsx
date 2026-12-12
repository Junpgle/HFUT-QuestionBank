import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {remarkMemoryKeywords} from '../utils/memoryKeywords.js';

export default function MarkdownEngine({children, components, memoryKeywords}) {
  const plugins=memoryKeywords?.length
    ? [remarkGfm,[remarkMemoryKeywords,{keywords:memoryKeywords}]]
    : [remarkGfm];
  return <ReactMarkdown remarkPlugins={plugins} components={components}>{children}</ReactMarkdown>;
}

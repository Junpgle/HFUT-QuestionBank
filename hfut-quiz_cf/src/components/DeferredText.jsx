import {Component, lazy, Suspense} from 'react';

const MarkdownEngine=lazy(()=>import('./MarkdownEngine.jsx'));
const ReleaseNotes=lazy(()=>import('./ReleaseNotes.jsx').then(m=>({default:m.ReleaseNotes})));

// 慢网或格式化模块加载失败时保留可读文本，不让弹窗挡住首页操作。
class TextBoundary extends Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?this.props.fallback:this.props.children;}
}

export function DeferredText({content, release=false, ...props}){
  if(!content&&!release)return null;
  const fallback=<span className="whitespace-pre-wrap break-words">{String(content??'')}</span>;
  return <TextBoundary fallback={fallback}>
    <Suspense fallback={fallback}>
      {release?<ReleaseNotes content={content}/>:<MarkdownEngine {...props}>{content}</MarkdownEngine>}
    </Suspense>
  </TextBoundary>;
}

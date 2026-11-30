import {useId,useState} from 'react';
import {ChevronDown} from 'lucide-react';

export function CollapsibleExplanation({children,heading='答案解析',icon=null}){
  const [open,setOpen]=useState(true);
  const id=useId();
  return <section>
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2 font-bold text-sm">{icon}<span>{heading}</span></div>
      <button type="button" data-question-collapse aria-expanded={open} aria-controls={id} onClick={()=>setOpen(v=>!v)} className="shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-500/10 dark:text-blue-400">
        {open?'收起解析':'展开解析'}<ChevronDown size={14} aria-hidden="true" className={'qbank-collapse-chevron '+(open?'rotate-180':'')}/>
      </button>
    </div>
    <div id={id} data-qbank-collapse={open?'open':'closed'} aria-hidden={!open} inert={!open}>
      <div className="qbank-collapse-inner"><div className="pt-3">{children}</div></div>
    </div>
  </section>;
}

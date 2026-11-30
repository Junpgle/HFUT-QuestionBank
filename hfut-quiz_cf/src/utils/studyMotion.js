import {useLayoutEffect,useRef} from 'react';

export const motionAllowed=()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 保留题卡、工具栏及输入状态，仅移动当前题目的内容。
export function useQuestionMotion(key,index){
  const ref=useRef(null),previous=useRef(null);
  useLayoutEffect(()=>{
    const old=previous.current;
    previous.current={key,index};
    if(key==null||!old||old.key===key||!motionAllowed())return;
    const target=ref.current?.querySelector('[data-qbank-question-content]')||ref.current;
    if(!target?.animate)return;
    const backwards=Number.isFinite(index)&&Number.isFinite(old.index)&&index<old.index;
    const animation=target.animate([
      {translate:(backwards?'-12px':'12px')+' 0',opacity:.72},
      {translate:'0px 0',opacity:1}
    ],{duration:200,easing:'cubic-bezier(.22,1,.36,1)'});
    animation.id='qbank-question-switch';
    return ()=>animation.cancel();
  },[key,index]);
  return ref;
}

// 高亮框是独立于题号背景和强化液位的真实 DOM 元素。
export function useMovingQuestionIndicator(selectionKey){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const grid=ref.current,indicator=grid?.querySelector('[data-qbank-question-indicator]');
    if(!grid||!indicator)return;
    const selected=grid.querySelector('[aria-current="true"]');
    if(!selected){indicator.hidden=true;delete grid.dataset.qbankIndicatorReady;return;}
    const update=()=>{
      if(!selected.offsetWidth||!selected.offsetHeight){indicator.hidden=true;delete grid.dataset.qbankIndicatorReady;return;}
      const first=indicator.hidden;
      if(first)delete grid.dataset.qbankIndicatorReady;
      indicator.hidden=false;
      indicator.style.transform='translate3d('+selected.offsetLeft+'px,'+selected.offsetTop+'px,0)';
      indicator.style.width=selected.offsetWidth+'px';
      indicator.style.height=selected.offsetHeight+'px';
      if(first)indicator.getBoundingClientRect();
      grid.dataset.qbankIndicatorReady='true';
    };
    update();
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(update):null;
    observer?.observe(grid);observer?.observe(selected);
    return ()=>observer?.disconnect();
  },[selectionKey]);
  return ref;
}

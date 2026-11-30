import {useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {cancelLayoutMotion,watchMotionEnvironment} from '../utils/studyMotion';
import {ArrowLeftRight} from 'lucide-react';

const preferenceKey='qbank-wide-study-hand';
function readHand(){
  try{return localStorage.getItem(preferenceKey)==='left'?'left':'right';}
  catch{return 'right';}
}

// The preference is shared between quiz and smart learning on this device.
export function WideHandToggle({className=''}) {
  const [hand,setHand]=useState(readHand);
  const animations=useRef(new Map());
  useEffect(()=>{
    const current=animations.current;
    const cancel=()=>{for(const a of current.values())a.cancel();current.clear();};
    const stop=watchMotionEnvironment(cancel,{resize:true});
    return ()=>{stop();cancel();};
  },[]);
  const next=hand==='left'?'right':'left';
  const label=next==='left'?'切换为左手布局':'切换为右手布局';
  function toggle(event){
    const layout=event.currentTarget.closest('[data-wide-study]');
    const motion=layout&&window.matchMedia('(min-width: 768px) and (any-pointer: coarse) and (prefers-reduced-motion: no-preference)').matches&&typeof layout.animate==='function'&&window.CSS?.supports('translate','1px');
    if(motion){
      const grid=event.currentTarget.closest('[data-wide-study-grid]');
      const panels=[...layout.children,...(grid?[grid.firstElementChild,grid.querySelector(':scope > [data-wide-study-actions]')]:[])].filter(el=>el&&el.getClientRects().length);
      // FLIP：先记录当前可见位置，再更新真实布局；嵌套面板扣除父级位移，避免重复移动。
      const before=new Map(panels.map(el=>[el,el.getBoundingClientRect().left]));
      cancelLayoutMotion(layout);
      for(const animation of animations.current.values())animation.cancel();
      animations.current.clear();
      flushSync(()=>setHand(next));
      const offsets=new Map(panels.map(el=>[el,before.get(el)-el.getBoundingClientRect().left]));
      for(const el of panels){
        const parent=panels.find(candidate=>candidate!==el&&candidate.contains(el));
        const dx=offsets.get(el)-(parent?offsets.get(parent):0);
        if(Math.abs(dx)<0.5)continue;
        // 独立 translate 不覆盖题卡已有的 transform 入场动画。
        const animation=el.animate([{translate:`${dx}px 0`},{translate:'0px 0'}],{
          duration:320,easing:'cubic-bezier(0.22, 1, 0.36, 1)',
        });
        animation.id='qbank-wide-hand-swap';
        animations.current.set(el,animation);
        animation.onfinish=()=>{
          if(animations.current.get(el)===animation)animations.current.delete(el);
        };
      }
    }else{
      for(const animation of animations.current.values())animation.cancel();
      animations.current.clear();
      setHand(next);
    }
    try{localStorage.setItem(preferenceKey,next);}catch{/* Keep the current session usable. */}
  }
  const appearance='gap-1 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
  return <button type="button" data-wide-hand={hand} aria-label={label} title={label}
    className={'wide-hand-toggle shrink-0 items-center justify-center '+appearance+' '+className}
    onClick={toggle}>
    <ArrowLeftRight size={15} aria-hidden="true"/>
    <span>{next==='left'?'左手':'右手'}</span>
  </button>;
}

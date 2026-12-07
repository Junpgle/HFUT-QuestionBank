import {useEffect,useRef,useState} from 'react';
import {cancelLayoutMotion,motionAllowed,watchMotionEnvironment} from '../utils/studyMotion';
import {Maximize,Minimize} from 'lucide-react';

let fullscreenPending=false;
const activeFullscreen=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
const canFullscreen=()=>Boolean(
  (document.fullscreenEnabled!==false&&document.documentElement.requestFullscreen)||
  (document.webkitFullscreenEnabled!==false&&document.documentElement.webkitRequestFullscreen)
);
const defaultClass='inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:text-blue-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-blue-400';
const fallbackClass='fixed z-40 qbank-fixed-corner';

export function FullscreenButton({className=defaultClass,size=18,withLabel=false,fallback=false,menuItem=false}){
  const [active,setActive]=useState(activeFullscreen);
  const [supported,setSupported]=useState(canFullscreen);
  const [pending,setPending]=useState(false);
  // 图标动画只在按钮自身切换全屏状态时播放；切页重新挂载时不重播，避免看起来在闪。
  const [justToggled,setJustToggled]=useState(false);
  const animationRef=useRef(null),frameRef=useRef(null),mounted=useRef(true);
  useEffect(()=>{
    const sync=()=>{setActive(activeFullscreen());setSupported(canFullscreen());};
    mounted.current=true;
    sync();
    const cancel=()=>{cancelAnimationFrame(frameRef.current);animationRef.current?.cancel();};
    const stop=watchMotionEnvironment(cancel,{resize:true});
    document.addEventListener('fullscreenchange',sync);
    document.addEventListener('webkitfullscreenchange',sync);
    return ()=>{
      mounted.current=false;stop();cancel();
      document.removeEventListener('fullscreenchange',sync);
      document.removeEventListener('webkitfullscreenchange',sync);
    };
  },[]);
  const toggle=async()=>{
    if(fullscreenPending)return;
    fullscreenPending=true;setPending(true);
    cancelAnimationFrame(frameRef.current);animationRef.current?.cancel();
    const wasActive=activeFullscreen();
    const panel=document.querySelector('[data-wide-study-grid] > :first-child');
    cancelLayoutMotion(panel?.closest('[data-wide-study]'));
    const before=panel?.getBoundingClientRect();
    try{
      if(activeFullscreen()){
        const exit=document.exitFullscreen||document.webkitExitFullscreen;
        if(exit)await exit.call(document);
      }else{
        const root=document.documentElement;
        const enter=document.fullscreenEnabled!==false&&root.requestFullscreen?root.requestFullscreen:root.webkitRequestFullscreen;
        if(enter)await enter.call(root);
      }
    }catch{
      window.alert('当前浏览器无法切换全屏，请尝试浏览器的全屏功能。');
    }finally{
      fullscreenPending=false;
      if(mounted.current){setPending(false);setActive(activeFullscreen());setJustToggled(activeFullscreen()!==wasActive);}
      if(mounted.current&&before&&panel?.isConnected&&activeFullscreen()!==wasActive&&motionAllowed())frameRef.current=requestAnimationFrame(()=>{
        if(!panel.isConnected||!panel.animate||!motionAllowed())return;
        if(panel.getAnimations?.().some(a=>a.id==='qbank-wide-hand-swap'))return;
        const after=panel.getBoundingClientRect();
        if(!after.width||!after.height)return;
        const dx=Math.max(-48,Math.min(48,before.left-after.left));
        const dy=Math.max(-32,Math.min(32,before.top-after.top));
        const ratio=Math.max(.97,Math.min(1.03,before.width/after.width));
        if(Math.abs(dx)<.5&&Math.abs(dy)<.5&&Math.abs(ratio-1)<.001)return;
        const a=panel.animate([{translate:dx+'px '+dy+'px',scale:ratio},{translate:'0px 0px',scale:1}],{duration:320,easing:'cubic-bezier(.22,1,.36,1)'});
        a.id='qbank-fullscreen-layout';animationRef.current=a;
      });
    }
  };
  const label=active?'退出全屏':'全屏';
  return (
    <button type="button" data-fullscreen-control={menuItem?'menu':fallback?'fallback':'inline'}
      role={menuItem?'menuitem':undefined} aria-label={label} aria-pressed={menuItem?undefined:active} title={supported?label:'当前浏览器不支持网页全屏'}
      disabled={pending||(!supported&&!active)} aria-busy={pending} onClick={toggle}
      className={className+(fallback?' '+fallbackClass:'')+' shrink-0 disabled:opacity-40 disabled:cursor-not-allowed'}>
      {active?<Minimize size={size} aria-hidden="true" className={justToggled?'qbank-result-icon':undefined}/>:<Maximize size={size} aria-hidden="true" className={justToggled?'qbank-result-icon':undefined}/>}
      {withLabel&&label}
    </button>
  );
}

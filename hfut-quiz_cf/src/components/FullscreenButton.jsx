import {useEffect,useState} from 'react';
import {Maximize,Minimize} from 'lucide-react';

const activeFullscreen=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
const canFullscreen=()=>Boolean(
  (document.fullscreenEnabled!==false&&document.documentElement.requestFullscreen)||
  (document.webkitFullscreenEnabled!==false&&document.documentElement.webkitRequestFullscreen)
);
const defaultClass='inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:text-blue-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-blue-400';
const fallbackClass='fixed z-40 right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))]';

export function FullscreenButton({className=defaultClass,size=18,withLabel=false,fallback=false}){
  const [active,setActive]=useState(activeFullscreen);
  const [supported,setSupported]=useState(canFullscreen);
  useEffect(()=>{
    const sync=()=>{setActive(activeFullscreen());setSupported(canFullscreen());};
    sync();
    document.addEventListener('fullscreenchange',sync);
    document.addEventListener('webkitfullscreenchange',sync);
    return ()=>{
      document.removeEventListener('fullscreenchange',sync);
      document.removeEventListener('webkitfullscreenchange',sync);
    };
  },[]);
  const toggle=async()=>{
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
      setActive(activeFullscreen());
    }
  };
  const label=active?'退出全屏':'全屏';
  return (
    <button type="button" data-fullscreen-control={fallback?'fallback':'inline'}
      aria-label={label} aria-pressed={active} title={supported?label:'当前浏览器不支持网页全屏'}
      disabled={!supported&&!active} onClick={toggle}
      className={className+(fallback?' '+fallbackClass:'')+' shrink-0 disabled:opacity-40 disabled:cursor-not-allowed'}>
      {active?<Minimize size={size} aria-hidden="true"/>:<Maximize size={size} aria-hidden="true"/>}
      {withLabel&&label}
    </button>
  );
}

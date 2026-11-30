import {useState} from 'react';
import {ArrowLeftRight} from 'lucide-react';

const preferenceKey='qbank-wide-study-hand';
function readHand(){
  try{return localStorage.getItem(preferenceKey)==='left'?'left':'right';}
  catch{return 'right';}
}

// The preference is shared between quiz and smart learning on this device.
export function WideHandToggle({className='',compact=false}) {
  const [hand,setHand]=useState(readHand);
  const next=hand==='left'?'right':'left';
  const label=next==='left'?'切换为左手布局':'切换为右手布局';
  function toggle(){
    setHand(next);
    try{localStorage.setItem(preferenceKey,next);}catch{/* Keep the current session usable. */}
  }
  const appearance=compact
    ?'h-10 w-10 rounded-full text-slate-400 hover:bg-slate-100 hover:text-blue-600 active:bg-blue-50 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-blue-400 dark:active:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400'
    :'gap-1 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
  return <button type="button" data-wide-hand={hand} aria-label={label} title={label}
    className={'wide-hand-toggle shrink-0 items-center justify-center '+appearance+' '+className}
    onClick={toggle}>
    <ArrowLeftRight size={compact?18:15} aria-hidden="true"/>
    {!compact&&<span>{next==='left'?'左手':'右手'}</span>}
  </button>;
}

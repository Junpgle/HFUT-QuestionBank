import {useState} from 'react';
import {ArrowLeftRight} from 'lucide-react';

const preferenceKey='qbank-wide-study-hand';
function readHand(){
  try{return localStorage.getItem(preferenceKey)==='left'?'left':'right';}
  catch{return 'right';}
}

// The preference is shared between quiz and smart learning on this device.
export function WideHandToggle({className=''}) {
  const [hand,setHand]=useState(readHand);
  const next=hand==='left'?'right':'left';
  const label=next==='left'?'切换为左手布局':'切换为右手布局';
  function toggle(){
    setHand(next);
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

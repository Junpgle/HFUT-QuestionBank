import {useEffect,useRef,useState} from 'react';

const REVEAL_MS=1400;

// A status click still toggles immediately. The label is only visual feedback.
export function QuestionStatusButton({onClick,label,children,className='',...props}){
  const [expanded,setExpanded]=useState(false);
  const timer=useRef(null);
  const animation=useRef(null);
  useEffect(()=>()=>{clearTimeout(timer.current);animation.current?.cancel();},[]);
  function activate(event){
    clearTimeout(timer.current);
    setExpanded(true);
    timer.current=setTimeout(()=>setExpanded(false),REVEAL_MS);
    const icon=event.currentTarget.querySelector('svg');
    animation.current?.cancel();
    if(icon?.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      animation.current=icon.animate([{scale:1},{scale:1.2,offset:.45},{scale:1}],{duration:160,easing:'ease-out'});
    }
    onClick?.(event);
  }
  return <button {...props} type="button" data-question-status data-status-expanded={expanded}
    className={'question-status-button '+className} onClick={activate}>
    {children}
    <span className="question-status-label" aria-hidden="true">{label}</span>
  </button>;
}

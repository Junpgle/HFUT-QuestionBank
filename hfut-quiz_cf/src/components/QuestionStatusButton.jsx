import {useEffect,useRef,useState} from 'react';

const REVEAL_MS=1400;

// A status click still toggles immediately. The label is only visual feedback.
export function QuestionStatusButton({onClick,label,children,className='',...props}){
  const [expanded,setExpanded]=useState(false);
  const timer=useRef(null);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  function activate(event){
    clearTimeout(timer.current);
    setExpanded(true);
    timer.current=setTimeout(()=>setExpanded(false),REVEAL_MS);
    onClick?.(event);
  }
  return <button {...props} type="button" data-question-status data-status-expanded={expanded}
    className={'question-status-button '+className} onClick={activate}>
    {children}
    <span className="question-status-label" aria-hidden="true">{label}</span>
  </button>;
}

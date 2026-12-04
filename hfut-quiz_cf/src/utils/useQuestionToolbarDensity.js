import {useLayoutEffect,useRef} from 'react';

// Compare the toolbar's available width with its fully labeled, unwrapped width.
// Measure a hidden copy so expanding feedback never changes the compact decision.
export function useQuestionToolbarDensity(enabled=true){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const toolbar=ref.current;
    if(!enabled||!toolbar)return;
    let frame=0,active=true;
    function measure(){
      if(!active||!toolbar.isConnected)return;
      const available=toolbar.getBoundingClientRect().width;
      if(!available)return;
      if(window.matchMedia('(max-width: 639px)').matches){
        toolbar.dataset.questionToolbarCompact='true';
        return;
      }
      if(!toolbar.querySelector('[data-question-status]')){
        toolbar.dataset.questionToolbarCompact='false';
        return;
      }
      const clone=toolbar.cloneNode(true);
      clone.removeAttribute('data-testid');
      clone.removeAttribute('data-question-toolbar-compact');
      clone.setAttribute('data-question-toolbar-measure','');
      clone.setAttribute('aria-hidden','true');
      clone.inert=true;
      clone.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
      toolbar.parentElement.appendChild(clone);
      let required;
      try{required=clone.getBoundingClientRect().width;}
      finally{clone.remove();}
      const compact=String(required>available+1);
      if(toolbar.dataset.questionToolbarCompact!==compact)toolbar.dataset.questionToolbarCompact=compact;
    }
    function schedule(){
      if(frame)return;
      frame=requestAnimationFrame(()=>{frame=0;measure();});
    }
    measure();
    const resize=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
    resize?.observe(toolbar);
    const mutation=new MutationObserver(schedule);
    mutation.observe(toolbar,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','hidden']});
    window.addEventListener('resize',schedule);
    document.fonts?.ready.then(()=>{if(active)schedule();});
    return ()=>{
      active=false;
      cancelAnimationFrame(frame);
      resize?.disconnect();
      mutation.disconnect();
      window.removeEventListener('resize',schedule);
    };
  },[enabled]);
  return ref;
}

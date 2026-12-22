import {useLayoutEffect,useRef} from 'react';

// Compare the toolbar's available width with its fully labeled, unwrapped width.
// Measure a hidden copy so expanding feedback never changes the compact decision.
export function useQuestionToolbarDensity(enabled=true){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const toolbar=ref.current;
    if(!enabled||!toolbar)return;
    let frame=0,active=true;
    let lastMeasure=null;
    function getActionSignature(){
      const actions=toolbar.querySelector('[data-question-toolbar-actions]');
      if(!actions)return '';
      const controls=actions.querySelectorAll('button,a');
      let sig='';
      for(let i=0;i<controls.length;i++){
        const el=controls[i];
        if(el.hidden)continue;
        sig+=el.tagName+':'+(el.textContent||'').trim()+'|';
      }
      return sig;
    }
    function measure(force=false){
      if(!active||!toolbar.isConnected)return;
      const available=toolbar.getBoundingClientRect().width;
      if(!available)return;
      if(window.matchMedia('(max-width: 639px)').matches){
        toolbar.dataset.questionToolbarCompact='true';
        lastMeasure=null;
        return;
      }
      if(!toolbar.querySelector('[data-question-status]')){
        toolbar.dataset.questionToolbarCompact='false';
        lastMeasure=null;
        return;
      }
      const roundedAvailable=Math.round(available);
      const actionSignature=getActionSignature();
      if(!force&&lastMeasure&&lastMeasure.available===roundedAvailable&&lastMeasure.actionSignature===actionSignature){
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
      lastMeasure={available:roundedAvailable,actionSignature};
      const compact=String(required>available+1);
      if(toolbar.dataset.questionToolbarCompact!==compact)toolbar.dataset.questionToolbarCompact=compact;
    }
    function schedule(force=false){
      if(frame){
        if(force)lastMeasure=null;
        return;
      }
      frame=requestAnimationFrame(()=>{frame=0;measure(force);});
    }
    measure(true);
    const resize=typeof ResizeObserver==='function'?new ResizeObserver(()=>schedule(false)):null;
    resize?.observe(toolbar);
    const actions=toolbar.querySelector('[data-question-toolbar-actions]')||toolbar;
    const mutation=new MutationObserver(()=>schedule(false));
    mutation.observe(actions,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});
    const onResize=()=>schedule(false);
    window.addEventListener('resize',onResize);
    document.fonts?.ready.then(()=>{if(active)schedule(true);});
    return ()=>{
      active=false;
      cancelAnimationFrame(frame);
      resize?.disconnect();
      mutation.disconnect();
      window.removeEventListener('resize',onResize);
    };
  },[enabled]);
  return ref;
}

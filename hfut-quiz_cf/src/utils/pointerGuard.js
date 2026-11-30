// Reject pointer clicks left over from interrupted system gestures before React handles them.
export function installPointerGuard(win=window,doc=win.document){
  // Do not require pointer sequences on browsers that do not support Pointer Events.
  if(typeof win.PointerEvent!=='function')return ()=>{};
  let interrupted=false,gesture=null;
  const invalidate=()=>{interrupted=true;gesture=null;};
  const targetOf=e=>e.target?.closest?.('button,a,input,select,textarea,label,summary,[role="button"],[role="link"],[role="checkbox"],[role="radio"]')||e.target;
  const sameTarget=(a,b)=>a===b||!!(a?.contains?.(b)||b?.contains?.(a));
  const down=e=>{
    if(e.isPrimary===false||e.button!==0||doc.visibilityState==='hidden')return;
    gesture={id:e.pointerId,target:targetOf(e),x:e.clientX,y:e.clientY,touch:e.pointerType==='touch',complete:false};
  };
  const moved=e=>gesture?.touch&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>16;
  const move=e=>{if(gesture?.id===e.pointerId&&moved(e))invalidate();};
  const up=e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    if(moved(e)||!sameTarget(gesture.target,targetOf(e))){invalidate();return;}
    gesture.complete=true;
  };
  const click=e=>{
    // Keyboard, assistive technology and programmatic clicks normally have detail=0.
    if(!(e.detail>0||e.pointerType||e.sourceCapabilities?.firesTouchEvents))return;
    const fresh=gesture?.complete&&sameTarget(gesture.target,targetOf(e));
    gesture=null;
    if(doc.visibilityState==='hidden'||(interrupted&&!fresh)){
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    interrupted=false;
  };
  const listeners=[
    [win,'pointerdown',down,true],[win,'pointermove',move,true],
    [win,'pointerup',up,true],[win,'pointercancel',invalidate,true],
    [win,'touchcancel',invalidate,true],[win,'click',click,true],
    [doc,'visibilitychange',invalidate,false],[doc,'fullscreenchange',invalidate,false],
    [doc,'webkitfullscreenchange',invalidate,false],
    [win,'pagehide',invalidate,false],[win,'pageshow',invalidate,false],[win,'blur',invalidate,false],
  ];
  for(const [target,type,handler,capture] of listeners)target.addEventListener(type,handler,capture);
  return ()=>{for(const [target,type,handler,capture] of listeners)target.removeEventListener(type,handler,capture);};
}

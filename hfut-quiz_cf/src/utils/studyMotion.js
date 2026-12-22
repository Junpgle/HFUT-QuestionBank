import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';

export const motionAllowed=()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 仅取消 Qbank 自身的位移动画，不干扰 CSS 状态反馈与其他组件。
export function cancelLayoutMotion(root){
  for(const animation of root?.getAnimations?.({subtree:true})||[]){
    if(animation.id==='qbank-wide-hand-swap'||animation.id==='qbank-fullscreen-layout')animation.cancel();
  }
}
export function watchMotionEnvironment(cancel,{resize=false}={}){
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const changed=()=>{if(media.matches)cancel();};
  if(media.addEventListener)media.addEventListener('change',changed);
  else media.addListener?.(changed);
  if(resize)window.addEventListener('resize',cancel);
  return ()=>{
    if(media.removeEventListener)media.removeEventListener('change',changed);
    else media.removeListener?.(changed);
    if(resize)window.removeEventListener('resize',cancel);
  };
}

// 保留题卡、工具栏及输入状态，仅移动当前题目的内容。
export function useQuestionMotion(key,index){
  const ref=useRef(null),previous=useRef(null);
  useLayoutEffect(()=>{
    const old=previous.current;
    previous.current={key,index};
    if(key==null||!old||old.key==null||old.key===key||!motionAllowed())return;
    const target=ref.current?.querySelector('[data-qbank-question-content]')||ref.current;
    if(!target?.animate)return;
    const backwards=Number.isFinite(index)&&Number.isFinite(old.index)&&index<old.index;
    const animation=target.animate([
      {translate:(backwards?'-12px':'12px')+' 0',opacity:.78},
      {translate:'0px 0',opacity:1}
    ],{duration:130,easing:'cubic-bezier(.22,1,.36,1)'});
    animation.id='qbank-question-switch';
    const stop=watchMotionEnvironment(()=>animation.cancel(),{resize:true});
    return ()=>{stop();animation.cancel();};
  },[key,index]);
  return ref;
}

// 高亮框是独立于题号背景和强化液位的真实 DOM 元素。
export function useMovingQuestionIndicator(selectionKey){
  const ref=useRef(null);
  const updateRef=useRef(null);
  const selectedObserverRef=useRef(null);
  useLayoutEffect(()=>{
    const grid=ref.current;
    if(!grid)return;
    const indicator=grid.querySelector('[data-qbank-question-indicator]');
    if(!indicator)return;
    const update=()=>{
      const selected=grid.querySelector('[aria-current="true"]');
      if(!selected||!selected.offsetWidth||!selected.offsetHeight){
        indicator.hidden=true;
        delete grid.dataset.qbankIndicatorReady;
        return;
      }
      const first=indicator.hidden;
      if(first)delete grid.dataset.qbankIndicatorReady;
      indicator.hidden=false;
      indicator.style.transform='translate3d('+selected.offsetLeft+'px,'+selected.offsetTop+'px,0)';
      indicator.style.width=selected.offsetWidth+'px';
      indicator.style.height=selected.offsetHeight+'px';
      if(first||!grid.dataset.qbankIndicatorReady)indicator.getBoundingClientRect();
      grid.dataset.qbankIndicatorReady='true';
    };
    updateRef.current=update;
    const gridObserver=typeof ResizeObserver==='function'?new ResizeObserver(update):null;
    gridObserver?.observe(grid);
    const resize=()=>{delete grid.dataset.qbankIndicatorReady;update();};
    window.addEventListener('resize',resize);
    return ()=>{
      updateRef.current=null;
      selectedObserverRef.current?.disconnect();
      selectedObserverRef.current=null;
      gridObserver?.disconnect();
      window.removeEventListener('resize',resize);
    };
  },[]);
  useLayoutEffect(()=>{
    const grid=ref.current;
    if(!grid)return;
    updateRef.current?.();
    selectedObserverRef.current?.disconnect();
    const selected=grid.querySelector('[aria-current="true"]');
    if(selected&&typeof ResizeObserver==='function'){
      const obs=new ResizeObserver(()=>updateRef.current?.());
      obs.observe(selected);
      selectedObserverRef.current=obs;
      return ()=>{
        obs.disconnect();
        if(selectedObserverRef.current===obs)selectedObserverRef.current=null;
      };
    }
    selectedObserverRef.current=null;
  },[selectionKey]);
  return ref;
}

// 仅对仍然存在且可见的搜索结果做 FLIP，避免长列表同时播放动画。
export function useResultReflow(results,visible){
  const ref=useRef(null),previous=useRef(new Map()),running=useRef(new Map());
  useLayoutEffect(()=>{
    const box=ref.current;
    if(!visible||!box){previous.current.clear();return;}
    const items=[...box.querySelectorAll('[data-qbank-result-key]')];
    const old=previous.current;
    const next=new Map(items.map(el=>[el.dataset.qbankResultKey,el.offsetTop]));
    const animations=running.current;
    for(const a of animations.values())a.cancel();
    animations.clear();
    previous.current=next;
    if(!motionAllowed())return;
    const top=box.scrollTop,bottom=top+box.clientHeight;
    let budget=16;
    for(const el of items){
      const key=el.dataset.qbankResultKey,y=next.get(key),prior=old.get(key);
      if(y+el.offsetHeight<top||y>bottom)continue;
      if(budget<=0)break;
      if(prior===undefined){
        const a=el.animate?.([{opacity:.6,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:180,easing:'ease-out'});
        if(a){animations.set(key,a);budget--;a.onfinish=()=>{if(animations.get(key)===a)animations.delete(key);};}
      }else if(Math.abs(prior-y)>1){
        const a=el.animate?.([{translate:'0 '+Math.max(-160,Math.min(160,prior-y))+'px'},{translate:'0 0'}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'});
        if(a){animations.set(key,a);budget--;a.onfinish=()=>{if(animations.get(key)===a)animations.delete(key);};}
      }
    }
    const cancel=()=>{for(const a of animations.values())a.cancel();animations.clear();};
    const stop=watchMotionEnvironment(cancel,{resize:true});
    return ()=>{stop();cancel();};
  },[results,visible]);
  return ref;
}

export function swipeDirection(dx,dy){
  if(Math.abs(dx)<64||Math.abs(dx)<Math.abs(dy)*1.8)return 0;
  return dx<0?1:-1;
}

// 只允许从题干开始；按钮、翻译词、输入框及文本选择都不参与手势。
export function useQuestionSwipe(onNavigate,questionKey){
  const start=useRef(null),surface=useRef(null);
  const enabled=Boolean(onNavigate);
  useLayoutEffect(()=>{
    if(!enabled)return;
    const reset=()=>{start.current=null;surface.current?.style.removeProperty('--qbank-swipe-x');surface.current=null;};
    const events=[[window,'blur'],[window,'pagehide'],[window,'pageshow'],[window,'resize'],[document,'visibilitychange'],[document,'fullscreenchange'],[document,'webkitfullscreenchange']];
    for(const [target,name] of events)target.addEventListener(name,reset);
    return ()=>{reset();for(const [target,name] of events)target.removeEventListener(name,reset);};
  },[questionKey,enabled]);
  if(!enabled)return {};
  return {
    onTouchStart:e=>{
      start.current=null;
      e.currentTarget.style.removeProperty('--qbank-swipe-x');
      if(!onNavigate||e.touches.length!==1||e.target.closest?.('button,a,input,textarea,select,[contenteditable],[role="button"],[title="点击查看离线翻译"]'))return;
      if(window.getSelection()?.toString())return;
      const t=e.touches[0];
      surface.current=e.currentTarget;
      start.current={x:t.clientX,y:t.clientY,id:t.identifier,axis:null};
    },
    onTouchMove:e=>{
      const s=start.current;
      if(!s||e.touches.length!==1||e.touches[0].identifier!==s.id){start.current=null;e.currentTarget.style.removeProperty('--qbank-swipe-x');return;}
      const t=e.touches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;
      if(!s.axis&&Math.max(Math.abs(dx),Math.abs(dy))>12)s.axis=Math.abs(dx)>Math.abs(dy)*1.5?'x':'y';
      if(s.axis==='x'&&motionAllowed())e.currentTarget.style.setProperty('--qbank-swipe-x',Math.max(-28,Math.min(28,dx*.18))+'px');
    },
    onTouchEnd:e=>{
      const s=start.current,t=e.changedTouches[0];
      start.current=null;surface.current=null;e.currentTarget.style.removeProperty('--qbank-swipe-x');
      if(!s||!t||e.touches.length||t.identifier!==s.id||s.axis!=='x'||window.getSelection()?.toString())return;
      const direction=swipeDirection(t.clientX-s.x,t.clientY-s.y);
      if(direction)onNavigate?.(direction);
    },
    onTouchCancel:e=>{start.current=null;surface.current=null;e.currentTarget.style.removeProperty('--qbank-swipe-x');}
  };
}

export function useAnimatedNumber(value){
  const [display,setDisplay]=useState(()=>motionAllowed()?0:value);
  const last=useRef(display);
  useEffect(()=>{
    const update=next=>{last.current=next;setDisplay(prev=>prev===next?prev:next);};
    if(!motionAllowed()){const frame=requestAnimationFrame(()=>update(value));return ()=>cancelAnimationFrame(frame);}
    const from=last.current;
    if(from===value)return;
    let frame,start;
    const tick=now=>{
      start??=now;
      const p=Math.min(1,(now-start)/420);
      const next=Math.round(from+(value-from)*(1-(1-p)**3));
      update(next);
      if(p<1)frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    const stop=watchMotionEnvironment(()=>{cancelAnimationFrame(frame);update(value);});
    return ()=>{stop();cancelAnimationFrame(frame);};
  },[value]);
  return display;
}

// 关闭动画可以被系统减少动态效果或视口改变立即结束；业务关闭只执行一次。
export function useModalExit(open=true){
  const panelRef=useRef(null),backdropRef=useRef(null),running=useRef(null);
  useEffect(()=>()=>{
    const operation=running.current;
    running.current=null;
    if(!operation)return;
    operation.stop?.();
    for(const a of operation.animations)a.cancel();
    delete operation.panel.dataset.qbankClosing;
  },[open]);
  function close(callback,{shared=false}={}){
    if(running.current)return;
    const panel=panelRef.current,backdrop=backdropRef.current;
    if(!panel?.animate||!motionAllowed()||(shared&&document.startViewTransition)){callback?.();return;}
    const mobile=window.matchMedia('(max-width: 639px)').matches;
    // 关闭时从正在显示的状态开始，不强行跳回入场动画的终点。
    const current=getComputedStyle(panel);
    const fadeBackdrop=backdrop?.animate&&backdrop!==panel;
    const animations=[panel.animate([{opacity:current.opacity,transform:current.transform},{opacity:fadeBackdrop?current.opacity:0,transform:mobile?'translateY(24px)':'scale(.98) translateY(8px)'}],{duration:180,easing:'ease-in',fill:'forwards'})];
    if(fadeBackdrop)animations.push(backdrop.animate([{opacity:getComputedStyle(backdrop).opacity},{opacity:0}],{duration:180,easing:'ease-in',fill:'forwards'}));
    const operation={animations,panel,stop:null};
    running.current=operation;
    panel.dataset.qbankClosing='true';
    let done=false;
    function finish(){
      if(done||running.current!==operation)return;
      done=true;
      operation.stop?.();
      // 保留退出终态直到 React 卸载弹窗，避免最后一帧闪回。
      for(const a of animations){try{a.finish();}catch{/* 已取消时不影响关闭 */}}
      callback?.();
    }
    operation.stop=watchMotionEnvironment(finish,{resize:true});
    // 外部取消动画也完成关闭；组件卸载时 running 已清空，不再回调。
    Promise.all(animations.map(a=>a.finished)).then(finish,finish);
  }
  return {panelRef,backdropRef,close,isClosing:()=>Boolean(running.current)};
}

// 只在题目身份改变时回到题面顶部，不干扰同一道题内的阅读、输入和解析展开。
export function useQuestionScrollReset(key){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    if(key!=null&&ref.current)ref.current.scrollTop=0;
  },[key]);
  return ref;
}

function setRootClasses(classes,active){
  const root=typeof document!=='undefined'?document.documentElement:null;
  if(!root)return;
  for(const cls of classes){
    if(!cls)continue;
    if(active)root.classList.add(cls);
    else root.classList.remove(cls);
  }
}

function setActiveVtFlag(el,active){
  if(!el?.dataset)return;
  if(active)el.dataset.qbankVtActive='true';
  else delete el.dataset.qbankVtActive;
}

export function runSharedElementTransition({fromEl,toSelector,name='modal',update,rootClasses=['local-transition']}={}){
  if(typeof document==='undefined'||typeof document.startViewTransition!=='function'||!motionAllowed()){
    update?.();
    return null;
  }
  const hasFrom=Boolean(fromEl&&document.contains(fromEl));
  if(!hasFrom&&!toSelector){
    update?.();
    return null;
  }
  const prevFromName=hasFrom?fromEl.style.viewTransitionName:'';
  setRootClasses(rootClasses,true);
  if(hasFrom){
    setActiveVtFlag(fromEl,true);
    fromEl.style.viewTransitionName=name;
  }
  let toEl=null;
  let prevToName='';
  let transition;
  try{
    transition=document.startViewTransition(()=>{
      flushSync(()=>{
        if(hasFrom)fromEl.style.viewTransitionName=prevFromName;
        update?.();
      });
      if(toSelector){
        toEl=document.querySelector(toSelector);
        if(toEl){
          setActiveVtFlag(toEl,true);
          prevToName=toEl.style.viewTransitionName;
          toEl.style.viewTransitionName=name;
        }
      }
    });
  }catch{
    if(hasFrom){
      fromEl.style.viewTransitionName=prevFromName;
      setActiveVtFlag(fromEl,false);
    }
    if(toEl){
      toEl.style.viewTransitionName=prevToName;
      setActiveVtFlag(toEl,false);
    }
    setRootClasses(rootClasses,false);
    update?.();
    return null;
  }
  transition.ready?.catch(()=>{});
  transition.finished?.catch(()=>{}).finally(()=>{
    if(hasFrom){
      fromEl.style.viewTransitionName=prevFromName;
      setActiveVtFlag(fromEl,false);
    }
    if(toEl){
      toEl.style.viewTransitionName=prevToName;
      setActiveVtFlag(toEl,false);
    }
    setRootClasses(rootClasses,false);
  });
  return transition;
}

export function useSharedModalTransition({name='modal',dialog=false,panelSelector=null}={}){
  const triggerRef=useRef(null);
  const seqRef=useRef(0);
  const prevTriggerNameRef=useRef('');
  const activeTransitionRef=useRef(null);
  const rootClassesRef=useRef(dialog?['local-transition','qbank-dialog-transition']:['local-transition']);
  useEffect(()=>{
    rootClassesRef.current=dialog?['local-transition','qbank-dialog-transition']:['local-transition'];
  },[dialog]);

  const waitForTransition=useCallback(()=>activeTransitionRef.current||Promise.resolve(),[]);

  const open=useCallback(async (triggerOrEvent,applyOpen,{preload,setModule,immediate=false}={})=>{
    const buttonEl=triggerOrEvent?.currentTarget||triggerOrEvent||null;
    let loadedMod=preload?.getModule?.()||null;
    if(preload&&!loadedMod){
      if(immediate){
        preload.load().catch(()=>{});
      }else{
        if(buttonEl?.setAttribute)buttonEl.setAttribute('aria-busy','true');
        try{
          loadedMod=await preload.load();
        }catch(error){
          console.error('弹窗代码加载失败',error);
          window.alert?.('页面资源加载失败，请检查网络后重试。');
          return;
        }finally{
          if(buttonEl?.removeAttribute)buttonEl.removeAttribute('aria-busy');
        }
        if(buttonEl&&!document.contains(buttonEl)){
          if(setModule&&loadedMod)setModule(loadedMod);
          applyOpen?.();
          return;
        }
      }
    }
    const commitOpen=()=>{
      if(setModule&&loadedMod)setModule(loadedMod);
      applyOpen?.();
    };
    const canTransition=typeof document!=='undefined'&&typeof document.startViewTransition==='function'&&motionAllowed()&&Boolean(buttonEl&&document.contains(buttonEl));
    if(!canTransition){
      triggerRef.current=null;
      prevTriggerNameRef.current='';
      commitOpen();
      return;
    }
    const seq=++seqRef.current;
    const classes=rootClassesRef.current;
    const previousName=buttonEl.style.viewTransitionName||'';
    triggerRef.current=buttonEl;
    prevTriggerNameRef.current=previousName;
    setRootClasses(classes,true);
    setActiveVtFlag(buttonEl,true);
    buttonEl.style.viewTransitionName=name;
    let panelEl=null;
    let transition;
    try{
      transition=document.startViewTransition(()=>{
        flushSync(()=>{
          buttonEl.style.viewTransitionName=previousName;
          commitOpen();
        });
        if(panelSelector){
          panelEl=document.querySelector(panelSelector);
          if(panelEl){
            setActiveVtFlag(panelEl,true);
            panelEl.style.viewTransitionName=name;
            panelEl.style.animation='none';
          }
        }
        document.querySelectorAll('.qbank-modal-panel, .qbank-modal-backdrop').forEach(el=>{el.style.animation='none';});
      });
    }catch{
      buttonEl.style.viewTransitionName=previousName;
      setActiveVtFlag(buttonEl,false);
      if(panelEl){
        panelEl.style.viewTransitionName='';
        setActiveVtFlag(panelEl,false);
      }
      if(seq===seqRef.current)setRootClasses(classes,false);
      commitOpen();
      return;
    }
    transition.ready?.catch(()=>{});
    const finished=transition.finished?.catch(()=>{});
    activeTransitionRef.current=finished||null;
    finished?.finally(()=>{
      buttonEl.style.viewTransitionName=previousName;
      setActiveVtFlag(buttonEl,false);
      if(panelEl){
        panelEl.style.viewTransitionName='';
        setActiveVtFlag(panelEl,false);
      }else if(panelSelector){
        const currentPanel=document.querySelector(panelSelector);
        if(currentPanel){
          currentPanel.style.viewTransitionName='';
          setActiveVtFlag(currentPanel,false);
        }
      }
      if(seq===seqRef.current){
        activeTransitionRef.current=null;
        setRootClasses(classes,false);
      }
    });
  },[name,panelSelector]);

  const close=useCallback((applyClose)=>{
    activeTransitionRef.current=null;
    const buttonEl=triggerRef.current;
    const previousName=prevTriggerNameRef.current||'';
    const canTransition=typeof document!=='undefined'&&typeof document.startViewTransition==='function'&&motionAllowed();
    let panelEl=panelSelector&&typeof document!=='undefined'?document.querySelector(panelSelector):null;
    if(!canTransition||(panelSelector&&!panelEl)){
      triggerRef.current=null;
      prevTriggerNameRef.current='';
      applyClose?.();
      return;
    }
    const seq=++seqRef.current;
    const classes=rootClassesRef.current;
    setRootClasses(classes,true);
    if(panelEl){
      setActiveVtFlag(panelEl,true);
      panelEl.style.viewTransitionName=name;
    }
    let transition;
    try{
      transition=document.startViewTransition(()=>{
        flushSync(()=>{
          applyClose?.();
          if(buttonEl&&document.contains(buttonEl)){
            setActiveVtFlag(buttonEl,true);
            buttonEl.style.viewTransitionName=name;
          }
        });
      });
    }catch{
      if(buttonEl){
        buttonEl.style.viewTransitionName=previousName;
        setActiveVtFlag(buttonEl,false);
      }
      if(panelEl){
        panelEl.style.viewTransitionName='';
        setActiveVtFlag(panelEl,false);
      }
      if(seq===seqRef.current){
        setRootClasses(classes,false);
        triggerRef.current=null;
        prevTriggerNameRef.current='';
      }
      applyClose?.();
      return;
    }
    transition.ready?.catch(()=>{});
    transition.finished?.catch(()=>{}).finally(()=>{
      if(buttonEl){
        buttonEl.style.viewTransitionName=previousName;
        setActiveVtFlag(buttonEl,false);
      }
      if(panelEl){
        panelEl.style.viewTransitionName='';
        setActiveVtFlag(panelEl,false);
      }
      if(seq===seqRef.current){
        setRootClasses(classes,false);
        triggerRef.current=null;
        prevTriggerNameRef.current='';
      }
    });
  },[name,panelSelector]);

  return {open,close,triggerRef,waitForTransition};
}

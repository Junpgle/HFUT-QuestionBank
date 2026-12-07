import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowRight,Sparkles,X} from 'lucide-react';

const STORAGE_PREFIX='qbank_feature_guide_seen_v1';
const memorySeen=new Set();

function storageKey(featureId,userId){
  const scope=userId===undefined||userId===null||userId===''?'guest':'user:'+String(userId);
  return STORAGE_PREFIX+':'+encodeURIComponent(scope)+':'+encodeURIComponent(String(featureId));
}

function hasSeen(key){
  if(memorySeen.has(key))return true;
  try{
    if(window.localStorage.getItem(key)==='1'){
      memorySeen.add(key);
      return true;
    }
  }catch{/* Storage may be unavailable in private browsing. */}
  return false;
}

function markSeen(key){
  memorySeen.add(key);
  try{window.localStorage.setItem(key,'1');}catch{/* Keep the in-memory fallback for this session. */}
}

export function useFeatureGuide(featureId,userId,{autoShow=false}={}){
  const key=storageKey(featureId,userId);
  const [record,setRecord]=useState({key:'',visible:false});
  const initializedKeyRef=useRef('');

  useEffect(()=>{
    // React StrictMode replays effects in development. Do not hide a guide
    // that was just marked as shown by the first effect pass.
    if(initializedKeyRef.current===key)return;
    initializedKeyRef.current=key;
    const seen=hasSeen(key);
    if(autoShow&&!seen){
      markSeen(key);
      setRecord({key,visible:true});
    }else{
      setRecord({key,visible:false});
    }
  },[key,autoShow]);

  const showOnce=useCallback(()=>{
    if(hasSeen(key)){
      initializedKeyRef.current=key;
      setRecord(current=>current.key===key?current:{key,visible:false});
      return false;
    }
    initializedKeyRef.current=key;
    markSeen(key);
    setRecord({key,visible:true});
    return true;
  },[key]);

  const dismiss=useCallback(()=>{
    initializedKeyRef.current=key;
    markSeen(key);
    setRecord(current=>current.key===key?{...current,visible:false}:{key,visible:false});
  },[key]);

  return {
    visible:record.key===key&&record.visible,
    showOnce,
    dismiss,
  };
}

export function FeatureGuide({
  visible,
  variant='popover',
  placement='bottom-end',
  title,
  description,
  actionLabel,
  onAction,
  onDismiss,
  testId,
  className='',
}){
  if(!visible)return null;
  const activate=()=>{if(onAction)onAction();else onDismiss?.();};
  const close=()=>onDismiss?.();

  if(variant==='toast'){
    return (
      <section
        role="status"
        aria-live="polite"
        data-testid={testId}
        className={'pointer-events-auto w-full rounded-2xl border border-blue-100 bg-white/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 '+className}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300">
            <Sparkles size={16} aria-hidden="true"/>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</p>
            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{description}</p>
            {actionLabel&&<button type="button" onClick={activate} className="mt-2 text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">{actionLabel}</button>}
          </div>
          <button type="button" onClick={close} aria-label="关闭引导" title="关闭引导" className="shrink-0 -m-1 rounded-lg p-2.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200">
            <X size={16} aria-hidden="true"/>
          </button>
        </div>
      </section>
    );
  }

  const alignClass=placement==='bottom-start'?'left-0':'right-0';
  const arrowAlign=placement==='bottom-start'?'left-5':placement==='bottom-search'?'':'right-5';
  const arrowStyle=placement==='bottom-search'?{left:'calc(100% - 7rem)',right:'auto'}:undefined;
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid={testId}
      className={'absolute '+alignClass+' top-full z-[80] mt-3 w-[min(19rem,calc(100vw-2rem))] rounded-2xl border border-blue-100 bg-white p-4 text-left shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 '+className}
    >
      <span aria-hidden="true" style={arrowStyle} className={'absolute -top-1.5 '+arrowAlign+' h-3 w-3 rotate-45 border-l border-t border-blue-100 bg-white dark:border-slate-700 dark:bg-slate-900'}/>
      <div className="relative flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300">
          <Sparkles size={16} aria-hidden="true"/>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</p>
          <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{description}</p>
          {actionLabel&&<div className="mt-3 flex justify-end"><button type="button" onClick={activate} className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700">{actionLabel}<ArrowRight size={13} aria-hidden="true"/></button></div>}
        </div>
        <button type="button" onClick={close} aria-label="关闭引导" title="关闭引导" className="shrink-0 -m-1 rounded-lg p-2.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200">
          <X size={16} aria-hidden="true"/>
        </button>
      </div>
    </div>
  );
}

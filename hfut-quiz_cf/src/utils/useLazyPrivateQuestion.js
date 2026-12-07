import {useEffect,useRef,useState} from 'react';

// Fetch one private question only while its placeholder is near the visible scroll area.
export function useLazyPrivateQuestion(provider,questionId,rootRef,rootMargin='320px 0px'){
  const hostRef=useRef(null);
  const [question,setQuestion]=useState(null);
  const [error,setError]=useState('');
  const [retryVersion,setRetryVersion]=useState(0);

  useEffect(()=>{
    if(!provider||!questionId){setQuestion(null);setError('');return;}
    const host=hostRef.current;
    if(!host)return;
    let active=true,visible=false,loading=false,loaded=false;
    setQuestion(null);setError('');
    const load=async()=>{
      if(!active||!visible||loading||loaded)return;
      loading=true;
      try{
        const value=await provider.getQuestion(questionId);
        if(!value)throw new Error('题目不存在，请重新打开题库');
        if(active&&visible){loaded=true;setQuestion(value);}
      }catch(err){
        if(active&&visible)setError(err?.message||'题目读取失败');
      }finally{loading=false;}
    };
    if(typeof IntersectionObserver==='undefined'){
      visible=true;
      load();
      return ()=>{active=false;};
    }
    const observer=new IntersectionObserver(entries=>{
      visible=entries.some(entry=>entry.isIntersecting);
      if(visible){setError('');load();}
      else{loaded=false;setQuestion(null);setError('');}
    },{root:rootRef?.current||null,rootMargin});
    observer.observe(host);
    return ()=>{active=false;observer.disconnect();};
  },[provider,questionId,rootRef,rootMargin,retryVersion]);

  return {hostRef,question,error,retry:()=>setRetryVersion(value=>value+1)};
}

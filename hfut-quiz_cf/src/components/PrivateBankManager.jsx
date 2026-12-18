import {useEffect,useRef,useState} from 'react';
import {formatInviteTimestamp,groupInvites} from '../utils/privateBankInviteView.js';
import {api} from '../api.js';
import {encryptPrivateBankPayload} from '../utils/privateBankCrypto.js';
import {createPrivateBankWorker} from '../utils/privateBankWorkerClient.js';
import {preparePrivateBankUpload} from '../utils/privateBanks.js';
import {normalizePrivateBankQuestionAliases,reconcilePrivateBankChapters} from '../utils/privateBankQuestionIdentity.js';
import {isMyBank} from '../utils/myBanks.js';
import {safeGet} from '../utils/storage';
import {getBankCacheKey} from '../config/quizConfig';
import {BookOpen,Copy,KeyRound,Loader2,LockKeyhole,ShieldCheck,Trash2,Upload,X,ChevronDown,History,Users,Settings2,Share2} from 'lucide-react';

const dateText=value=>value?formatInviteTimestamp(value):'永久有效';
const inviteStatusLabel={active:'可兑换',used:'已用完',expired:'已过期',revoked:'已撤销'};
export function PrivateBankManager({subjects=[],customSubjects=[],choices=[],isGuest=false,onRequireLogin,onChange,onUnlockPrivateBank,onListingChanged}){
  const fileRef=useRef(null);
  const manageReqRef=useRef(0);
  // React state updates are asynchronous; use a synchronous lock to prevent
  // two rapid clicks from submitting the same encrypted bank version twice.
  const confirmUploadLockRef=useRef(false);
  const [uploadTarget,setUploadTarget]=useState(null);
  const [pendingUpload,setPendingUpload]=useState(null);
  const [uploading,setUploading]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const [manageBank,setManageBank]=useState(null);
  const [manageTab,setManageTab]=useState('invites');
  const [historyOpen,setHistoryOpen]=useState(false);
  const [inviteNow,setInviteNow]=useState(()=>Date.now());
  useEffect(()=>{if(!manageBank)return;setInviteNow(Date.now());const timer=setInterval(()=>setInviteNow(Date.now()),30000);return()=>clearInterval(timer);},[manageBank?.bankId]);
  const [listing,setListing]=useState(null);
  const [savingListing,setSavingListing]=useState(false);
  const [invites,setInvites]=useState([]);
  const groupedInvites=groupInvites(invites,inviteNow);
  const [grants,setGrants]=useState([]);
  const [loadingManage,setLoadingManage]=useState(false);
  const [inviteType,setInviteType]=useState('dynamic');
  const [maxUses,setMaxUses]=useState('');
  const [expiresAt,setExpiresAt]=useState('');
  const [creatingInvite,setCreatingInvite]=useState(false);
  const [newCode,setNewCode]=useState('');
  const [busyId,setBusyId]=useState('');
  const [redeemCode,setRedeemCode]=useState('');
  const [redeeming,setRedeeming]=useState(false);
  const [localSubjectId,setLocalSubjectId]=useState('');
  const [creatingLocal,setCreatingLocal]=useState(false);
  const [bankTab,setBankTab]=useState('owned');
  const owned=subjects.filter(subject=>subject.privateBank&&subject.owner);
  const unlocked=subjects.filter(subject=>subject.privateBank&&!subject.owner);
  const requireLogin=()=>{if(isGuest)onRequireLogin?.();};
  const chooseFile=target=>{
    if(isGuest){requireLogin();return;}
    setError('');setNotice('');setPendingUpload(null);setUploadTarget(target||null);fileRef.current?.click();
  };
  const redeemInvite=async event=>{
    event?.preventDefault?.();
    if(isGuest){requireLogin();return;}
    const code=redeemCode.trim().replace(/\s+/g,'').toUpperCase();
    if(!code){setError('请先输入邀请码');return;}
    setRedeeming(true);setError('');setNotice('');
    try{
      const result=await api.redeemPrivateBank(code);
      if(!result?.bank)throw new Error('服务器没有返回题库授权信息');
      onUnlockPrivateBank?.(result.bank);
      setBankTab(result.bank.owner?'owned':'unlocked');
      setRedeemCode('');
      setNotice(result.bank.owner?'你是该题库创建者，已经拥有访问权限，不会消耗邀请码。':result.alreadyUnlocked?'你已经拥有这份题库的访问权限，不会重复消耗邀请码。':'兑换成功，题库已加入「我解锁的」。');
    }catch(err){setError(err.message||'邀请码兑换失败');}
    finally{setRedeeming(false);}
  };
  const commitPreparedUpload=async pending=>{
    const {target,bankId,version,prepared}=pending;
    const encrypted=await encryptPrivateBankPayload(prepared.payload,bankId,version);
    const body={bankId,version,metadata:prepared.metadata,crypto:encrypted};
    const result=target
      ?await api.updatePrivateBank(bankId,body)
      :await api.createPrivateBank(body);
    if(!result?.bank)throw new Error('服务器没有返回题库信息');
    onUnlockPrivateBank?.({...result.bank,lectures:prepared.payload.lectures});
    setBankTab('owned');
    setNotice(target?'题库已加密更新；题目身份、答案修订和章节编号已完成映射。':'题库已加密上传，已加入「我创建的」。');
    return true;
  };
  const uploadSource=async(source,target=null,fallbackName='')=>{
    setUploading(true);setError('');setNotice('');
    let previousBankWorker=null,queuedForPreview=false;
    try{
      if(new Blob([JSON.stringify(source)]).size>1_750_000)throw new Error('题库内容超过 1,750,000 字节安全上限');
      const bankId=target?.bankId||crypto.randomUUID().replace(/-/g,'');
      const version=target?Number(target.version)+1:1;
      const prepared=preparePrivateBankUpload(source,bankId,fallbackName);
      if(target){
        setNotice('正在读取旧版本并核对题目、答案修订和章节…');
        previousBankWorker=createPrivateBankWorker(bankId);
        const session=await previousBankWorker.createReadSession(api.getCurrentUser()?.id);
        const oldResponse=await api.getPrivateBankSession(bankId,{
          sessionId:session.sessionId,
          clientPublicKey:session.clientPublicKey,
          ...(session.deviceId?{deviceId:session.deviceId}:{})
        });
        if(Number(oldResponse?.bank?.version)!==Number(target.version))throw new Error('题库版本已变化，请刷新题库列表后重新更新');
        const oldSummary=await previousBankWorker.load(oldResponse);
        if(!oldSummary?.questionCount||!Array.isArray(oldSummary.questionIds)||!Array.isArray(oldSummary.questions)||!Array.isArray(oldSummary.chapters))throw new Error('无法读取旧版题库，已取消更新以保护用户学习进度');
        const matches=await previousBankWorker.matchQuestions(prepared.payload.questions);
        if(!Array.isArray(matches)||matches.length!==prepared.payload.questions.length)throw new Error('题目映射校验失败，已取消更新以保护用户学习进度');
        const chapterResult=reconcilePrivateBankChapters(
          oldSummary.chapters,
          prepared.payload.lectures,
          prepared.payload.questions,
          matches
        );
        const existingIds=new Set(oldSummary.questionIds),reservedIds=new Set([...oldSummary.questionIds,...(oldSummary.questionAliases||[]).map(alias=>alias.fromId)]),assignedIds=new Set(),claimedOldIds=new Set(),oldToNextId=new Map();
        const createFreshId=()=>{
          for(let attempt=0;attempt<20;attempt++){
            const random=crypto.getRandomValues(new Uint32Array(2));
            const suffix=((BigInt(random[0])<<32n)|BigInt(random[1])).toString();
            const id='PRV-'+bankId+'-Q'+suffix;
            if(!reservedIds.has(id)&&!assignedIds.has(id)){assignedIds.add(id);return id;}
          }
          throw new Error('无法生成新的题目编号，请稍后重试');
        };
        const questions=chapterResult.questions.map((question,index)=>{
          const match=matches[index];
          const previousId=match.previousId;
          const mergedPreviousIds=[...new Set((match.mergedPreviousIds||[]).filter(id=>id&&id!==previousId))];
          if(previousId&&(!existingIds.has(previousId)||assignedIds.has(previousId)))throw new Error('题目映射出现重复或不存在的旧编号，已取消更新');
          const id=previousId?(assignedIds.add(previousId),previousId):createFreshId();
          const representedOldIds=previousId?[previousId,...mergedPreviousIds]:[];
          for(const oldId of representedOldIds){
            if(!existingIds.has(oldId)||claimedOldIds.has(oldId))throw new Error('重复题目合并映射出现重复或不存在的旧编号，已取消更新');
            claimedOldIds.add(oldId);
            oldToNextId.set(oldId,id);
          }
          const answerChangedAtVersion=previousId
            ?(match.answerChanged?version:Math.max(1,Number(match.previousAnswerChangedAtVersion)||1))
            :version;
          return {...question,id,answerChangedAtVersion};
        });
        if(new Set(questions.map(question=>question.id)).size!==questions.length)throw new Error('题目编号出现冲突，已取消更新');
        prepared.payload.lectures=chapterResult.lectures;
        prepared.payload.questions=questions;
        // Carry forward old aliases and flatten them directly onto the surviving IDs.
        const aliasMap=new Map();
        for(const alias of oldSummary.questionAliases||[]){
          const nextTarget=oldToNextId.get(alias.toId)||(assignedIds.has(alias.toId)?alias.toId:null);
          if(nextTarget&&alias.fromId!==nextTarget&&!assignedIds.has(alias.fromId))aliasMap.set(alias.fromId,nextTarget);
        }
        for(const [oldId,nextId] of oldToNextId){
          if(oldId!==nextId&&!assignedIds.has(oldId))aliasMap.set(oldId,nextId);
        }
        prepared.payload.questionAliases=normalizePrivateBankQuestionAliases(
          [...aliasMap].map(([fromId,toId])=>({fromId,toId})),
          bankId,
          questions.map(question=>question.id)
        );
        const matched=matches.filter(match=>match.status==='matched'&&match.previousId);
        const matchedOldIds=new Set();
        for(const match of matches){
          if(match.previousId)matchedOldIds.add(match.previousId);
          for(const oldId of match.mergedPreviousIds||[])matchedOldIds.add(oldId);
        }
        const ambiguousCount=matches.filter(match=>match.status==='ambiguous').length;
        const unmatchableCount=matches.filter(match=>match.status==='unmatchable').length;
        const report={
          oldQuestionCount:oldSummary.questionCount,
          newQuestionCount:questions.length,
          matchedSameAnswer:matched.filter(match=>!match.answerChanged).length,
          matchedAnswerChanged:matched.filter(match=>match.answerChanged).length,
          newQuestions:matches.filter(match=>match.status==='new').length,
          mergedDuplicateQuestions:matches.reduce((total,match)=>total+(match.mergedPreviousIds||[]).length,0),
          ambiguousCount,
          unmatchableCount,
          removedQuestions:Math.max(0,oldSummary.questionCount-matchedOldIds.size),
          renamedChapters:chapterResult.mapping.filter(chapter=>chapter.renamed).length,
          newChapters:chapterResult.mapping.filter(chapter=>!chapter.reused).length,
          chapterMappings:chapterResult.mapping,
          previewRows:matches.slice(0,10).map((match,index)=>({
            number:index+1,
            previousId:match.previousId,
            mergedPreviousIds:match.mergedPreviousIds||[],
            nextId:questions[index].id,
            status:match.status,
            answerChanged:match.answerChanged
          }))
        };
        setPendingUpload({target,bankId,version,prepared,report});
        setNotice('');
        queuedForPreview=true;
        return 'preview';
      }
      await commitPreparedUpload({target:null,bankId,version,prepared});
      return true;
    }catch(err){
      setError(err.message||'题库上传失败');
      return false;
    }finally{
      previousBankWorker?.dispose();
      setUploading(false);
      if(!queuedForPreview)setUploadTarget(null);
    }
  };
  const confirmPendingUpload=async()=>{
    // This guard is synchronous, unlike the uploading state used by the UI.
    // It closes the narrow double-click window before React can re-render.
    if(confirmUploadLockRef.current)return;
    const pending=pendingUpload;
    if(!pending||pending.report.ambiguousCount||pending.report.unmatchableCount||uploading)return;
    confirmUploadLockRef.current=true;
    setUploading(true);setError('');setNotice('');
    try{
      await commitPreparedUpload(pending);
      setPendingUpload(null);
      setUploadTarget(null);
    }catch(err){
      if(Number(err?.status)===409){
        // A 409 means this preview's base version is no longer current. It may
        // also mean another identical submit already advanced the bank. Never
        // resend this payload with a guessed version: refresh metadata and
        // require a new mapping preview before another update.
        setPendingUpload(null);
        setUploadTarget(null);
        try{
          const latest=await api.getPrivateBanks({force:true});
          const latestBank=(latest?.banks||[]).find(bank=>bank.bankId===pending.bankId);
          if(latestBank){
            onUnlockPrivateBank?.(latestBank);
            setBankTab('owned');
            if(Number(latestBank.version)>=Number(pending.version)){
              setError('服务器当前版本为 v'+latestBank.version+'，共 '+(Number(latestBank.questionCount)||0)+' 道题。本次提交可能已由另一请求先完成；题库列表已刷新，请先核对题库，不要重复提交同一版本。');
            }else{
              setError('服务器当前版本为 v'+latestBank.version+'，本次预览基于旧版本。题库列表已刷新，请重新选择原始 JSON、重新生成映射预览后再更新。');
            }
          }else{
            setError('服务器检测到题库版本冲突，且刷新后未找到该题库。请重新加载题库列表后再操作。');
          }
        }catch(refreshError){
          setError('服务器检测到题库版本冲突，自动刷新失败。请重新加载题库列表；不要直接重试旧的映射预览。');
        }
      }else{
        setError(err.message||'题库更新失败；原版本未被覆盖');
      }
    }finally{
      confirmUploadLockRef.current=false;
      setUploading(false);
    }
  };
  const cancelPendingUpload=()=>{
    if(uploading)return;
    setPendingUpload(null);
    setUploadTarget(null);
    setNotice('已取消本次题库更新，原版本保持不变。');
  };
  const uploadFile=async event=>{
    const file=event.target.files?.[0];
    event.target.value='';
    if(!file)return;
    try{
      if(file.size>1_750_000)throw new Error('题库文件超过 1,750,000 字节安全上限');
      const source=JSON.parse(await file.text());
      const fallbackName=file.name.replace(/\.[^.]+$/,'').trim();
      await uploadSource(source,uploadTarget,fallbackName);
    }catch(err){setUploadTarget(null);setError(err.message||'题库文件读取失败');}
  };
  const createFromLocal=async()=>{
    if(isGuest){requireLogin();return;}
    const subject=customSubjects.find(item=>String(item.id)===localSubjectId);
    if(!subject){setError('请先选择一份本地自定义题库');return;}
    setCreatingLocal(true);setError('');setNotice('');
    try{
      const bank=await safeGet(getBankCacheKey(subject.id))||subject.questionBank;
      if(!bank||typeof bank!=='object')throw new Error('本地题库数据不存在，请先打开题库确认已完成导入');
      const entries=Object.entries(bank).filter(([,rows])=>Array.isArray(rows));
      if(!entries.length)throw new Error('这份本地题库没有可上传的章节或题目');
      const usedIds=new Set();
      const chapters=entries.map(([key,rows])=>{
        let id=Number(key);
        if(!Number.isSafeInteger(id)||id<=0||usedIds.has(id)){id=1;while(usedIds.has(id))id+=1;}
        usedIds.add(id);
        const existing=Array.isArray(subject.lectures)?subject.lectures.find(item=>Number(item.id)===id):null;
        const name=String(existing?.name||rows.find(item=>String(item?.category||'').trim())?.category||('章节'+id)).trim();
        return {key,id,name};
      });
      const source={
        name:subject.name,
        shortName:subject.shortName||subject.name,
        category:subject.category||'自建题库',
        description:subject.description||'由本地自定义题库创建的私有副本',
        icon:subject.icon||'🔒',
        lectures:chapters.map(({id,name})=>({id,name})),
        questions:chapters.flatMap(({key,id,name})=>(bank[key]||[]).map(question=>({
          ...question,
          lectureId:id,
          category:String(question?.category||name)
        })))
      };
      if(!source.questions.length)throw new Error('这份本地自定义题库没有题目');
      const success=await uploadSource(source);
      if(success)setLocalSubjectId('');
    }catch(err){setError(err.message||'从本地题库创建失败');}
    finally{setCreatingLocal(false);}
  };
  const closeManage=()=>{manageReqRef.current++;setManageBank(null);};
  const openManage=async bank=>{
    const reqId=++manageReqRef.current;
    setManageBank(bank);setManageTab('invites');setHistoryOpen(false);setListing(null);setInvites([]);setGrants([]);setInviteType('dynamic');setMaxUses('');setExpiresAt('');setNewCode('');setError('');setNotice('');setLoadingManage(true);
    try{
      const [inviteResult,grantResult,listingResult]=await Promise.all([
        api.getPrivateBankInvites(bank.bankId),
        api.getPrivateBankGrants(bank.bankId),
        api.getPrivateBankListing(bank.bankId).catch(()=>null)
      ]);
      if(reqId!==manageReqRef.current)return;
      if(listingResult?.listing)setListing({...listingResult.listing,description:bank.description||''});
      setInvites(inviteResult?.invites||[]);
      setGrants(grantResult?.grants||[]);
    }catch(err){if(reqId===manageReqRef.current)setError(err.message||'读取题库管理信息失败');}
    finally{if(reqId===manageReqRef.current)setLoadingManage(false);}
  };
  const saveListing=async()=>{
    if(!manageBank||!listing||savingListing)return;
    setSavingListing(true);setError('');
    try{
      const result=await api.savePrivateBankListing(manageBank.bankId,listing);
      const updated={...manageBank,description:result.description};
      setManageBank(updated);setListing({...result.listing,description:result.description});
      onUnlockPrivateBank?.(updated);onListingChanged?.();
      setNotice('展示与试用设置已保存');
    }catch(err){setError(err.message||'保存展示设置失败');}
    finally{setSavingListing(false);}
  };
  const refreshManage=async()=>{
    if(!manageBank)return;
    const [inviteResult,grantResult]=await Promise.all([
      api.getPrivateBankInvites(manageBank.bankId),
      api.getPrivateBankGrants(manageBank.bankId)
    ]);
    setInvites(inviteResult?.invites||[]);
    setInviteNow(Date.now());
    setGrants(grantResult?.grants||[]);
  };
  const createInvite=async()=>{
    if(!manageBank||creatingInvite)return;
    setCreatingInvite(true);setError('');setNotice('');setNewCode('');
    try{
      const result=await api.createPrivateBankInvite(manageBank.bankId,{
        type:inviteType,
        maxUses:inviteType==='static'&&maxUses.trim()?Number(maxUses):null,
        expiresAt:expiresAt?new Date(expiresAt).toISOString():null
      });
      if(!result?.code)throw new Error('服务器没有返回邀请码');
      setNewCode(result.code);
      setNotice(inviteType==='dynamic'?'动态邀请码已刷新，旧动态码立即失效。':'静态邀请码已创建 · '+(result.invite?.maxUses==null?'不限兑换人数':'最多 '+result.invite.maxUses+' 人')+' · '+dateText(result.invite?.expiresAt)+'。请立即复制保存。');
      await refreshManage();
    }catch(err){setError(err.message||'邀请码创建失败');}
    finally{setCreatingInvite(false);}
  };
  const revokeInvite=async invite=>{
    if(!window.confirm('确定撤销这个邀请码吗？已经获得的题库授权不会因此自动撤销。'))return;
    setBusyId(invite.id);setError('');
    try{await api.revokePrivateBankInvite(manageBank.bankId,invite.id);await refreshManage();}
    catch(err){setError(err.message||'撤销邀请码失败');}
    finally{setBusyId('');}
  };
  const renderInvite=invite=><div key={invite.id} className="flex items-start justify-between gap-2 px-3 py-2.5">
    <div className="min-w-0 flex-1 space-y-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <strong className="text-slate-800 dark:text-slate-100">{invite.type==='dynamic'?'动态单次码':'静态共享码'}</strong>
        <span className={'rounded px-1.5 py-0.5 text-[0.625rem] font-semibold '+(invite.status==='active'?'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300':'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400')}>{inviteStatusLabel[invite.status]}</span>
        <span className="tabular-nums text-slate-600 dark:text-slate-300">已兑 {invite.usedCount??0}/{invite.maxUses??'不限'}{invite.status==='active'&&invite.maxUses!=null?' · 剩 '+Math.max(0,Number(invite.maxUses)-Number(invite.usedCount||0)):''}</span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[0.6875rem] leading-5 text-slate-500 dark:text-slate-400"><span>创建：{formatInviteTimestamp(invite.createdAt)}</span><span>有效期：{dateText(invite.expiresAt)}</span>{invite.revokedAt&&<span>撤销：{formatInviteTimestamp(invite.revokedAt)}</span>}</div>
    </div>
    {invite.status==='active'&&<button type="button" onClick={()=>revokeInvite(invite)} disabled={busyId===invite.id} className="shrink-0 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400">撤销</button>}
  </div>;
  const revokeGrant=async grant=>{
    if(!window.confirm('确定撤销 '+(grant.username||('用户 '+grant.userId))+' 的题库访问权限吗？撤销后会立即阻止后续读取和云同步，但已同步的个人学习记录会保留，日后重新授权可继续；已经在对方打开页面中解密的题目无法远程回收。'))return;
    setBusyId('user-'+grant.userId);setError('');
    try{await api.revokePrivateBankGrant(manageBank.bankId,grant.userId);await refreshManage();}
    catch(err){setError(err.message||'撤销授权失败');}
    finally{setBusyId('');}
  };
  const deleteBank=async()=>{
    if(!manageBank||!window.confirm('删除后题库不可恢复，所有受邀用户都将无法继续读取，且所有用户关联的云端学习进度、答题历史和智能学习记录都会被清理。已经在打开页面中解密的题目无法远程回收。确定删除吗？'))return;
    setBusyId('delete');setError('');
    try{
      await api.deletePrivateBank(manageBank.bankId);
      setManageBank(null);setInvites([]);setGrants([]);
      onChange?.(manageBank.id,false);
      onUnlockPrivateBank?.({...manageBank,deleted:true});
      setNotice('题库已删除。');onListingChanged?.();
    }catch(err){setError(err.message||'删除题库失败');}
    finally{setBusyId('');}
  };
  const copyCode=async()=>{
    if(!newCode)return;
    try{await navigator.clipboard.writeText(newCode);setNotice('邀请码已复制。');}
    catch{setNotice('请手动选中邀请码并复制。');}
  };
  const buildInviteShareText=()=>{
    if(!newCode||!manageBank)return '';
    const params=new URLSearchParams();
    const bankName=String(manageBank.name||'私有题库').replace(/\s+/g,' ').trim().slice(0,100);
    const category=String(manageBank.category||'其他').replace(/\s+/g,' ').trim().slice(0,60);
    params.set('qbank-invite',newCode);
    params.set('qbank-name',bankName);
    params.set('qbank-category',category);
    params.set('qbank-count',String(Math.max(0,Number(manageBank.questionCount)||0)));
    const description=String(manageBank.description||'').replace(/\s+/g,' ').trim().slice(0,180);
    if(description)params.set('qbank-description',description);
    const inviteUrl=new URL(window.location.origin+window.location.pathname);
    const routeFragment=window.location.hash.replace(/^#/,'');
    const queryIndex=routeFragment.indexOf('?');
    const routePath=queryIndex>=0
      ?routeFragment.slice(0,queryIndex)
      :(routeFragment.startsWith('/')?routeFragment:'/square');
    const routeParams=new URLSearchParams();
    params.forEach((value,key)=>routeParams.set(key,value));
    inviteUrl.hash=routePath+'?'+routeParams.toString();
    return [
      '【Qbank · 合工大题库】',
      '面向合肥工业大学课程学习的题库平台，支持练习、智能学习、相似题对比与错题复习。',
      '',
      '你收到了一份私有题库邀请：',
      '题库：'+bankName,
      '分类：'+category,
      '题量：'+String(Math.max(0,Number(manageBank.questionCount)||0))+' 道',
      description?'简介：'+description:'',
      '邀请码：'+newCode,
      '进入网站：'+inviteUrl.toString(),
      '打开链接后，Qbank 会自动识别邀请码；登录后点击“兑换并解锁”即可。'
    ].join('\n');
  };
  const copyShare=async()=>{
    const text=buildInviteShareText();
    if(!text)return;
    try{await navigator.clipboard.writeText(text);setNotice('完整邀请内容已复制，可以直接发送给好友。');}
    catch{setNotice('剪贴板复制失败，请使用邀请码旁的按钮复制邀请码后手动分享。');}
  };
  const shareInvite=async()=>{
    const text=buildInviteShareText();
    if(!text)return;
    if(typeof navigator!=='undefined'&&typeof navigator.share==='function'){
      try{
        await navigator.share({title:'Qbank 私有题库邀请 · '+manageBank.name,text});
        setNotice('已打开系统分享面板。');
      }catch(err){
        if(err?.name!=='AbortError')await copyShare();
      }
      return;
    }
    await copyShare();
  };
  const renderBank=(bank,isOwner)=>{
    const added=!isGuest&&isMyBank(bank,choices);
    return <article key={bank.id} className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/50">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-xl" aria-hidden="true">{bank.icon||'🔒'}</span>
          <div className="min-w-0"><h4 className="break-words text-sm font-bold text-slate-800 dark:text-slate-100">{bank.name}</h4><p className="mt-1 text-[0.6875rem] text-slate-400">v{bank.version} · {bank.questionCount} 题</p></div>
        </div>
        {isOwner&&<span className="shrink-0 rounded-full bg-indigo-50 px-2 py-1 text-[0.625rem] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">创建者</span>}
      </div>
      <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{bank.description||bank.category}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={()=>onChange?.(bank.id,!added)} className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300">{added?'移出首页':'添加到首页'}</button>
        {isOwner
          ?<button type="button" onClick={()=>openManage(bank)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300">管理与分享</button>
          :<span className="flex items-center justify-center gap-1 rounded-lg bg-slate-50 px-2 py-2 text-[0.6875rem] text-slate-500 dark:bg-slate-800 dark:text-slate-400"><ShieldCheck size={13}/> 已获授权</span>}
      </div>
      {isOwner&&<button type="button" onClick={()=>chooseFile(bank)} disabled={uploading} className="mt-2 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"><Upload size={13}/> 更新题库文件</button>}
    </article>;
  };
  const visibleBanks=bankTab==='owned'?owned:unlocked;
  return <section className="h-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
    <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={uploadFile}/>
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300"><LockKeyhole size={20}/></div>
        <div className="min-w-0"><h2 className="text-base font-bold text-slate-800 dark:text-slate-100">私有题库</h2><p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">默认仅自己和授权用户可见；可主动开启广场展示及固定题目试用。</p></div>
      </div>
      <button type="button" onClick={()=>chooseFile(null)} disabled={uploading||creatingLocal} className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-300"><Upload size={14}/>上传 JSON</button>
    </div>
    {customSubjects.length>0&&<div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
      <div className="flex items-start gap-2"><BookOpen size={16} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400"/><div className="min-w-0"><p className="text-xs font-bold text-slate-700 dark:text-slate-200">将本地自定义题库创建为私有题库</p><p className="mt-1 text-[0.6875rem] leading-relaxed text-slate-500 dark:text-slate-400">无需导出或重新导入；创建后即可设置邀请码分享。</p></div></div>
      <div className="mt-3 flex min-w-0 flex-col gap-2 sm:flex-row">
        <select aria-label="选择本地自定义题库" value={localSubjectId} onChange={event=>setLocalSubjectId(event.target.value)} disabled={isGuest||uploading||creatingLocal} className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-indigo-400 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
          <option value="">选择一份本地题库</option>
          {customSubjects.map(subject=><option key={subject.id} value={subject.id}>{subject.name}</option>)}
        </select>
        <button type="button" onClick={createFromLocal} disabled={uploading||creatingLocal||(!isGuest&&!localSubjectId)} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500">{creatingLocal||uploading?<Loader2 size={14} className="animate-spin"/>:<LockKeyhole size={14}/>} {isGuest?'登录后创建':creatingLocal||uploading?'正在加密…':'创建私有题库'}</button>
      </div>
    </div>}
    {uploading&&<p className="mt-3 text-xs text-indigo-700 dark:text-indigo-300"><Loader2 size={13} className="mr-1 inline animate-spin"/>正在校验并加密；上传的题库正文仅以密文传输。</p>}
    {notice&&<p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">{notice}</p>}
    {error&&<p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:bg-red-950/30 dark:text-red-400">{error}</p>}
    <form onSubmit={redeemInvite} className="mt-4 flex min-w-0 flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60 sm:flex-row">
      <input value={redeemCode} onChange={event=>setRedeemCode(event.target.value.toUpperCase())} disabled={isGuest||redeeming} placeholder={isGuest?'登录后输入私有题库邀请码':'输入 QB- 开头的邀请码'} aria-label="私有题库邀请码" autoComplete="off" spellCheck={false} className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm tracking-wider text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"/>
      <button type="submit" disabled={redeeming||(!isGuest&&!redeemCode.trim())} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-xs font-bold text-white disabled:opacity-50 dark:bg-indigo-600">{redeeming?<Loader2 size={14} className="animate-spin"/>:<KeyRound size={14}/>} {isGuest?'登录后解锁':redeeming?'正在验证…':'兑换并解锁'}</button>
    </form>
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
      <div role="tablist" aria-label="私有题库列表" className="flex border-b border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950/60">
        <button type="button" role="tab" aria-selected={bankTab==='owned'} onClick={()=>setBankTab('owned')} className={'min-w-0 flex-1 rounded-lg px-3 py-2 text-xs font-bold transition '+(bankTab==='owned'?'bg-white text-indigo-700 shadow-sm dark:bg-slate-800 dark:text-indigo-300':'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200')}>我创建的 <span className="ml-1 tabular-nums opacity-70">{owned.length}</span></button>
        <button type="button" role="tab" aria-selected={bankTab==='unlocked'} onClick={()=>setBankTab('unlocked')} className={'min-w-0 flex-1 rounded-lg px-3 py-2 text-xs font-bold transition '+(bankTab==='unlocked'?'bg-white text-indigo-700 shadow-sm dark:bg-slate-800 dark:text-indigo-300':'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200')}>我解锁的 <span className="ml-1 tabular-nums opacity-70">{unlocked.length}</span></button>
      </div>
      <div role="tabpanel" className="p-2">
        {visibleBanks.length
          ?<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{visibleBanks.map(bank=>renderBank(bank,bankTab==='owned'))}</div>
          :<p className="px-3 py-4 text-center text-xs text-slate-400">{bankTab==='owned'?'还没有创建私有题库，可以从本地题库创建或上传 JSON。':'尚未解锁其他人分享的私有题库，输入邀请码即可解锁。'}</p>}
      </div>
    </div>
    {pendingUpload&&<div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/65 p-3 sm:p-5" role="dialog" aria-modal="true" aria-label="题库更新预检">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
        <header className="shrink-0 border-b border-slate-100 px-4 py-4 dark:border-slate-800 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><h3 className="text-base font-bold text-slate-800 dark:text-slate-100">更新前映射预检</h3><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{pendingUpload.target?.name||'私有题库'} · v{pendingUpload.target?.version} → v{pendingUpload.version}</p></div>
            <button type="button" onClick={cancelPendingUpload} disabled={uploading} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800" aria-label="关闭预检"><X size={18}/></button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">旧版本只在独立 Worker 内解密和匹配。以下仅展示映射结果，不会把旧题库正文发送到服务器。</p>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              ['完全匹配',pendingUpload.report.matchedSameAnswer,'text-emerald-600 dark:text-emerald-400'],
              ['答案修订',pendingUpload.report.matchedAnswerChanged,'text-amber-600 dark:text-amber-400'],
              ['新增题目',pendingUpload.report.newQuestions,'text-indigo-600 dark:text-indigo-400'],
              ['合并重复题',pendingUpload.report.mergedDuplicateQuestions||0,'text-emerald-600 dark:text-emerald-400'],
              ['匹配歧义',pendingUpload.report.ambiguousCount,'text-red-600 dark:text-red-400'],
              ['旧题未匹配',pendingUpload.report.removedQuestions,'text-slate-700 dark:text-slate-200'],
              ['新题库题量',pendingUpload.report.newQuestionCount,'text-slate-700 dark:text-slate-200']
            ].map(([label,value,color])=><div key={label} className="rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-800"><p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">{label}</p><p className={'mt-1 text-xl font-bold tabular-nums '+color}>{value}</p></div>)}
          </div>
          {(pendingUpload.report.ambiguousCount>0||pendingUpload.report.unmatchableCount>0)&&<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            <strong>为防止学习进度串题，本次更新已禁止提交。</strong>
            <p className="mt-1">有 {pendingUpload.report.ambiguousCount} 道题存在重复内容导致的身份匹配歧义，另有 {pendingUpload.report.unmatchableCount} 道题无法建立有效身份。请先整理 JSON，确保重复题目可区分后重新上传。</p>
          </div>}
          <section className="space-y-2">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">章节编号映射</h4>
            <div className="max-h-32 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-slate-800">
              {pendingUpload.report.chapterMappings.map(chapter=><div key={chapter.fromId} className="flex items-center justify-between gap-2 text-[0.6875rem]"><span className="min-w-0 truncate text-slate-600 dark:text-slate-300">{chapter.oldName?chapter.oldName+' → ':''}{chapter.name}</span><span className="shrink-0 tabular-nums text-slate-500">ID {chapter.id}{chapter.reused?' · 保留':' · 新建'}</span></div>)}
            </div>
            <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">章节同名时优先保留原 ID；章节改名时依据已匹配题目建立唯一映射；合并或拆分无法确认时使用新 ID。</p>
          </section>
          <section className="space-y-2">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">题目映射示例（前 10 题）</h4>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
              {pendingUpload.report.previewRows.map(row=><div key={row.number} className="grid grid-cols-[42px_minmax(0,1fr)] gap-2 border-b border-slate-100 px-3 py-2 last:border-b-0 dark:border-slate-800">
                <span className="text-[0.6875rem] text-slate-400">第 {row.number} 题</span>
                <div className="min-w-0">
                  <p className="break-all font-mono text-[0.625rem] text-slate-600 dark:text-slate-300">{row.previousId||'无旧编号'} → {row.nextId}</p>
                  <p className={'mt-0.5 text-[0.625rem] font-semibold '+(row.status==='ambiguous'?'text-red-600 dark:text-red-400':row.answerChanged?'text-amber-600 dark:text-amber-400':row.status==='matched'?'text-emerald-600 dark:text-emerald-400':'text-indigo-600 dark:text-indigo-400')}>{row.status==='ambiguous'?'身份匹配歧义':row.status==='unmatchable'?'无法匹配':row.answerChanged?'保留题目身份 · 答案修订':row.mergedPreviousIds?.length?('合并 '+row.mergedPreviousIds.length+' 道重复旧题并继承进度'):row.status==='matched'?'继承原题 ID':'新题 · 分配新 ID'}</p>
                </div>
              </div>)}
            </div>
          </section>
          {pendingUpload.report.matchedAnswerChanged>0&&<p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">答案修订的题目会保留收藏、已刷记录和历史；旧错题、掌握、背诵及连续答对状态会在用户下次打开新版本时重置。</p>}
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-5">
          <button type="button" onClick={cancelPendingUpload} disabled={uploading} className="min-h-10 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300">取消更新</button>
          <button type="button" onClick={confirmPendingUpload} disabled={uploading||pendingUpload.report.ambiguousCount>0||pendingUpload.report.unmatchableCount>0} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{uploading?<Loader2 size={14} className="animate-spin"/>:<ShieldCheck size={14}/>} {uploading?'正在加密上传…':'确认并加密更新'}</button>
        </footer>
      </div>
    </div>}
    {manageBank&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-2 sm:p-5" role="dialog" aria-modal="true" aria-label="私有题库管理">
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
        <header className="shrink-0 border-b border-slate-100 px-4 pt-4 dark:border-slate-800 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><h3 className="text-base font-bold text-slate-800 dark:text-slate-100">管理私有题库</h3><p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{manageBank.name} · v{manageBank.version} · {manageBank.questionCount??0} 题</p></div>
            <button type="button" onClick={closeManage} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="关闭"><X size={18}/></button>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-950" aria-label="管理分类">
            {[[ 'invites','邀请码',KeyRound,groupedInvites.active.length],['grants','已授权',Users,grants.length],['settings','展示设置',Settings2,null]].map(([id,label,Icon,count])=><button key={id} type="button" aria-pressed={manageTab===id} onClick={()=>setManageTab(id)} className={'flex min-h-10 min-w-0 items-center justify-center gap-1 rounded-lg px-1 py-2 text-xs font-bold transition '+(manageTab===id?'bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-300':'text-slate-500 dark:text-slate-400')}><Icon size={14} className="shrink-0"/><span>{label}</span>{count!==null&&<span className="tabular-nums">{count}</span>}</button>)}
          </div>
          <div className="h-3"/>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5">
          {loadingManage?<p className="py-8 text-center text-sm text-slate-500"><Loader2 className="mr-2 inline animate-spin" size={16}/>正在读取管理信息…</p>:<>
            {manageTab==='invites'&&<>
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={()=>setInviteType('dynamic')} aria-pressed={inviteType==='dynamic'} className={'rounded-lg px-3 py-2 text-xs font-bold '+(inviteType==='dynamic'?'bg-indigo-600 text-white':'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300')}>动态单次码</button>
              <button type="button" onClick={()=>setInviteType('static')} aria-pressed={inviteType==='static'} className={'rounded-lg px-3 py-2 text-xs font-bold '+(inviteType==='static'?'bg-indigo-600 text-white':'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300')}>静态共享码</button>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:items-end">
            {inviteType==='static'&&<label className="block text-xs text-slate-600 dark:text-slate-300">最多兑换人数（留空表示不限）<input type="number" min="1" max="10000" value={maxUses} onChange={event=>setMaxUses(event.target.value)} placeholder="不限" className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"/></label>}
            <label className="mt-3 block text-xs text-slate-600 dark:text-slate-300">有效期（留空表示永久有效）<input type="datetime-local" value={expiresAt} onChange={event=>setExpiresAt(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"/></label>
            <button type="button" onClick={createInvite} disabled={creatingInvite} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"><KeyRound size={14}/>{creatingInvite?'正在生成…':inviteType==='dynamic'?'刷新动态邀请码':'生成静态邀请码'}</button>
            </div>
            {newCode&&<div className="mt-3 rounded-lg border border-emerald-200 bg-white p-3 dark:border-emerald-900 dark:bg-slate-950">
              <p className="text-[0.6875rem] font-semibold text-emerald-700 dark:text-emerald-400">邀请码只显示这一次，请立即复制保存</p>
              <div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 break-all text-sm font-bold tracking-wider text-slate-800 dark:text-slate-100">{newCode}</code><button type="button" onClick={copyCode} className="shrink-0 rounded-lg bg-emerald-600 p-2 text-white" aria-label="复制邀请码"><Copy size={15}/></button></div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button type="button" onClick={copyShare} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"><Copy size={14}/>复制完整邀请内容</button>
                <button type="button" onClick={shareInvite} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"><Share2 size={14}/>{typeof navigator!=='undefined'&&typeof navigator.share==='function'?'系统分享':'分享邀请（复制）'}</button>
              </div>
              <p className="mt-2 text-[0.625rem] leading-relaxed text-slate-500 dark:text-slate-400">分享内容包含 Qbank 介绍、题库信息和专属链接。邀请码放在链接片段中，打开网站后由浏览器本地识别。</p>
            </div>}
          </div>
          <section className="mt-3 space-y-2">
            <div className="flex items-center justify-between gap-2"><h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">可用邀请码 <span className="ml-1 text-xs font-medium text-slate-500">{groupedInvites.active.length}</span></h4><span className="text-[0.6875rem] text-slate-500">按创建时间倒序</span></div>
            {groupedInvites.active.length?<div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">{groupedInvites.active.map(invite=>renderInvite(invite))}</div>:<p className="rounded-xl border border-dashed border-slate-200 px-3 py-3 text-center text-xs text-slate-500 dark:border-slate-700">暂无可用邀请码，可在上方生成。</p>}
            <button type="button" aria-expanded={historyOpen} aria-controls="private-bank-invite-history" onClick={()=>setHistoryOpen(v=>!v)} className="flex min-h-10 w-full items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:border-slate-800 dark:text-slate-300"><History size={15}/><span className="flex-1">历史邀请码 <span className="ml-1 text-slate-500">{groupedInvites.history.length}</span></span><span className="text-[0.6875rem] font-normal text-slate-500">已撤销 / 过期 / 用完</span><ChevronDown size={16} className={historyOpen?'rotate-180 transition-transform':'transition-transform'}/></button>
            {historyOpen&&<div id="private-bank-invite-history" className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">{groupedInvites.history.length?groupedInvites.history.map(invite=>renderInvite(invite)):<p className="p-3 text-center text-xs text-slate-500">暂无历史记录</p>}</div>}
          </section>
            </>}
            {manageTab==='grants'&&<>
          <div className="space-y-2">
            <h4 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">已授权用户 · {grants.length}</h4>
            {grants.length?<div className="space-y-2">{grants.map(grant=><div key={grant.userId} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
              <div><p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{grant.username||('用户 '+grant.userId)}</p><p className="mt-0.5 text-[0.6875rem] text-slate-400">授权于 {dateText(grant.grantedAt)}</p></div>
              <button type="button" onClick={()=>revokeGrant(grant)} disabled={busyId==='user-'+grant.userId} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400">撤销访问</button>
            </div>)}</div>:<p className="text-xs text-slate-400">暂时没有其他用户解锁。</p>}
          </div>
            </>}
            {manageTab==='settings'&&<>
          {!listing&&<p className="text-xs text-slate-500">展示设置暂不可用；邀请码生成、兑换及授权管理不受此项影响。</p>}
          {listing&&<section className="space-y-3 rounded-xl border border-indigo-100 p-4 dark:border-indigo-900/50">
            <h4 className="text-sm font-bold">展示与试用设置</h4>
            <label className="block text-xs">题库描述<textarea maxLength={300} value={listing.description} onChange={e=>setListing(v=>({...v,description:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-200 bg-transparent p-2 dark:border-slate-700" rows={3}/></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={listing.listed} onChange={e=>setListing(v=>({...v,listed:e.target.checked,trialEnabled:e.target.checked&&v.trialEnabled}))}/>在题库广场公开展示</label>
            {listing.listed&&<><label className="block text-xs">公开创建者署名<input maxLength={60} value={listing.creatorLabel} onChange={e=>setListing(v=>({...v,creatorLabel:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-200 bg-transparent p-2 dark:border-slate-700"/></label>
            <label className="block text-xs">邀请码获取说明<textarea maxLength={300} value={listing.contact} onChange={e=>setListing(v=>({...v,contact:e.target.value}))} placeholder="请联系某某获取邀请码（该说明将公开）" className="mt-1 w-full rounded-lg border border-slate-200 bg-transparent p-2 dark:border-slate-700" rows={2}/></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={listing.trialEnabled} onChange={e=>setListing(v=>({...v,trialEnabled:e.target.checked}))}/>开放固定 30 题免费试用</label>
            <p className="text-xs leading-relaxed text-slate-500">首次开启时按章节分散随机抽取 30 题（不足则为全部），抽取后永久固定，公开试用题可能被他人保存。关闭、重开或更新原题库均不更换快照，不提供重新抽取。其余正文始终需要授权。</p></>}
            <button type="button" disabled={savingListing} onClick={saveListing} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{savingListing?'正在保存…':'保存展示设置'}</button>
          </section>}
              <details className="mt-4 rounded-xl border border-red-200 p-3 dark:border-red-900/60"><summary className="cursor-pointer text-xs font-semibold text-red-600 dark:text-red-400">危险操作</summary><button type="button" onClick={deleteBank} disabled={busyId==='delete'} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400"><Trash2 size={14}/>删除题库</button></details>
            </>}
          </>}
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-5">
          <div className="min-w-0 flex-1 text-xs">{error?<p role="alert" className="break-words text-red-600 dark:text-red-400">{error}</p>:notice?<p role="status" className="break-words text-emerald-600 dark:text-emerald-400">{notice}</p>:null}</div>
          <button type="button" onClick={closeManage} className="shrink-0 rounded-lg bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">完成</button>
        </footer>
      </div>
    </div>}
  </section>;
}

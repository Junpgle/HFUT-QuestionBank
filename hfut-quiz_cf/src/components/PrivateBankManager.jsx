import {CORRECTION_TYPES,isObjective} from '../utils/correctionContract.js';
import {formatDisplayQuestionId} from '../utils/questionId.js';
import {useEffect,useRef,useState} from 'react';
import {formatInviteTimestamp,groupInvites} from '../utils/privateBankInviteView.js';
import {api} from '../api.js';
import {encryptPrivateBankPayload} from '../utils/privateBankCrypto.js';
import {createPrivateBankWorker} from '../utils/privateBankWorkerClient.js';
import {preparePrivateBankUpload} from '../utils/privateBanks.js';
import {applyManualUpdateMappings,buildPreparedPrivateBankUpdate} from '../utils/privateBankUpdatePreview.js';
import {PrivateBankUpdatePreviewModal} from './PrivateBankUpdatePreviewModal.jsx';
import {PrivateBankManageModal} from './PrivateBankManageModal.jsx';
import {isMyBank} from '../utils/myBanks.js';
import {safeGet} from '../utils/storage';
import {getBankCacheKey} from '../config/quizConfig';
import {BookOpen,KeyRound,Loader2,LockKeyhole,ShieldCheck,Upload} from 'lucide-react';
import {useSharedModalTransition} from '../utils/studyMotion.js';

const dateText=value=>value?formatInviteTimestamp(value):'永久有效';
export function PrivateBankManager({subjects=[],customSubjects=[],choices=[],isGuest=false,onRequireLogin,onChange,onUnlockPrivateBank,onListingChanged}){
  const fileRef=useRef(null);
  const manageReqRef=useRef(0);
  // React state updates are asynchronous; use a synchronous lock to prevent
  // two rapid clicks from submitting the same encrypted bank version twice.
  const confirmUploadLockRef=useRef(false);
  const previewWorkerRef=useRef(null);
  const manageModalTransition=useSharedModalTransition({dialog:true,panelSelector:'[data-qbank-manage-dialog]'});
  const previewModalTransition=useSharedModalTransition();
  const previewTriggerRef=useRef(null);
  const [uploadTarget,setUploadTarget]=useState(null);
  const [pendingUpload,setPendingUpload]=useState(null);
  const [previewWorker,setPreviewWorker]=useState(null);
  const disposePreviewWorker=()=>{
    const worker=previewWorkerRef.current;
    previewWorkerRef.current=null;
    setPreviewWorker(null);
    worker?.dispose();
  };
  useEffect(()=>()=>disposePreviewWorker(),[]);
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
  const [corrections,setCorrections]=useState([]);
  const [loadingManage,setLoadingManage]=useState(false);
  const [loadingCorrections,setLoadingCorrections]=useState(false);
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
  const chooseFile=(target,triggerEl=null)=>{
    if(isGuest){requireLogin();return;}
    disposePreviewWorker();
    previewTriggerRef.current=triggerEl;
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
    const {target,bankId,version,prepared,report}=pending;
    const encrypted=await encryptPrivateBankPayload(prepared.payload,bankId,version);
    const preserveQuestionIds=target
      ?(report?.matchedSameAnswerRows||[]).map(row=>row.nextId).filter(Boolean)
      :undefined;
    const body={bankId,version,metadata:prepared.metadata,crypto:encrypted,...(target?{preserveQuestionIds}:{})};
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
    disposePreviewWorker();
    setUploading(true);setError('');setNotice('');
    let previousBankWorker=null,queuedForPreview=false;
    try{
      if(new Blob([JSON.stringify(source)]).size>1_750_000)throw new Error('题库内容超过 1,750,000 字节安全上限');
      const bankId=target?.bankId||crypto.randomUUID().replace(/-/g,'');
      const version=target?Number(target.version)+1:1;
      const basePrepared=preparePrivateBankUpload(source,bankId,fallbackName);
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
        const matches=await previousBankWorker.matchQuestions(basePrepared.payload.questions);
        if(!Array.isArray(matches)||matches.length!==basePrepared.payload.questions.length)throw new Error('题目映射校验失败，已取消更新以保护用户学习进度');
        const {prepared,report}=buildPreparedPrivateBankUpdate({
          bankId,
          version,
          oldSummary,
          basePrepared,
          matches
        });
        previewWorkerRef.current=previousBankWorker;
        setPreviewWorker(previousBankWorker);
        previewModalTransition.open(previewTriggerRef.current,()=>{
          setPendingUpload({target,bankId,version,basePrepared,oldSummary,baseMatches:matches,manualMappings:[],prepared,report});
        });
        setNotice('');
        queuedForPreview=true;
        return 'preview';
      }
      await commitPreparedUpload({target:null,bankId,version,prepared:basePrepared});
      return true;
    }catch(err){
      setError(err.message||'题库上传失败');
      return false;
    }finally{
      if(!queuedForPreview){
        previousBankWorker?.dispose();
        if(previewWorkerRef.current===previousBankWorker){
          previewWorkerRef.current=null;
          setPreviewWorker(null);
        }
        setUploadTarget(null);
      }
      setUploading(false);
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
      disposePreviewWorker();
      previewModalTransition.close(()=>setPendingUpload(null));
      setUploadTarget(null);
    }catch(err){
      if(Number(err?.status)===409){
        // A 409 means this preview's base version is no longer current. It may
        // also mean another identical submit already advanced the bank. Never
        // resend this payload with a guessed version: refresh metadata and
        // require a new mapping preview before another update.
        disposePreviewWorker();
        previewModalTransition.close(()=>setPendingUpload(null));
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
        }catch{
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
  const updateManualMappings=updater=>{
    const pending=pendingUpload;
    if(!pending||uploading)return;
    if(!pending.basePrepared||!pending.baseMatches||!pending.oldSummary){
      setError('当前预检状态已过期，请关闭弹窗后重新选择 JSON 文件以使用人工指定迁移。');
      return;
    }
    try{
      const nextManualMappings=updater(pending.manualMappings||[]);
      const effectiveMatches=applyManualUpdateMappings(pending.baseMatches,pending.oldSummary,nextManualMappings);
      const {prepared,report}=buildPreparedPrivateBankUpdate({
        bankId:pending.bankId,
        version:pending.version,
        oldSummary:pending.oldSummary,
        basePrepared:pending.basePrepared,
        matches:effectiveMatches
      });
      setError('');
      setPendingUpload({...pending,manualMappings:nextManualMappings,prepared,report});
    }catch(err){
      setError(err.message||'人工指定迁移失败');
    }
  };
  const cancelPendingUpload=()=>{
    if(uploading)return;
    disposePreviewWorker();
    previewModalTransition.close(()=>setPendingUpload(null));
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
  const closeManage=()=>{manageReqRef.current++;manageModalTransition.close(()=>setManageBank(null));};
  const openManage=async (bank,triggerEl=null,initialTab='invites')=>{
    const reqId=++manageReqRef.current;
    manageModalTransition.open(triggerEl,()=>{
      setManageBank(bank);setManageTab(initialTab);setHistoryOpen(false);setListing(null);setInvites([]);setGrants([]);setCorrections([]);setInviteType('dynamic');setMaxUses('');setExpiresAt('');setNewCode('');setError('');setNotice('');setLoadingManage(true);
    });
    try{
      const [inviteResult,grantResult,listingResult,correctionResult]=await Promise.all([
        api.getPrivateBankInvites(bank.bankId),
        api.getPrivateBankGrants(bank.bankId),
        api.getPrivateBankListing(bank.bankId).catch(()=>null),
        api.getPrivateBankCorrections(bank.bankId).catch(()=>null)
      ]);
      if(reqId!==manageReqRef.current)return;
      if(listingResult?.listing)setListing({...listingResult.listing,description:bank.description||''});
      setInvites(inviteResult?.invites||[]);
      setGrants(grantResult?.grants||[]);
      setCorrections(Array.isArray(correctionResult?.items)?correctionResult.items:[]);
    }catch(err){if(reqId===manageReqRef.current)setError(err.message||'读取题库管理信息失败');}
    finally{if(reqId===manageReqRef.current)setLoadingManage(false);}
  };
  const saveListing=async()=>{
    if(!manageBank||!listing||savingListing)return;
    const reqId=manageReqRef.current;
    const bankId=manageBank.bankId;
    setSavingListing(true);setError('');
    try{
      const result=await api.savePrivateBankListing(bankId,listing);
      if(reqId!==manageReqRef.current)return;
      const updated={...manageBank,description:result.description};
      setManageBank(updated);setListing({...result.listing,description:result.description});
      onUnlockPrivateBank?.(updated);onListingChanged?.();
      setNotice('展示与试用设置已保存');
    }catch(err){if(reqId===manageReqRef.current)setError(err.message||'保存展示设置失败');}
    finally{if(reqId===manageReqRef.current)setSavingListing(false);}
  };
  const refreshManage=async()=>{
    if(!manageBank)return;
    const reqId=manageReqRef.current;
    const bankId=manageBank.bankId;
    const [inviteResult,grantResult]=await Promise.all([
      api.getPrivateBankInvites(bankId),
      api.getPrivateBankGrants(bankId)
    ]);
    if(reqId!==manageReqRef.current)return;
    setInvites(inviteResult?.invites||[]);
    setInviteNow(Date.now());
    setGrants(grantResult?.grants||[]);
  };
  const refreshCorrections=async()=>{
    if(!manageBank||loadingCorrections)return;
    const reqId=manageReqRef.current;
    const bankId=manageBank.bankId;
    setLoadingCorrections(true);setError('');
    try{
      const result=await api.getPrivateBankCorrections(bankId);
      if(reqId!==manageReqRef.current)return;
      const next=Array.isArray(result?.items)?result.items:[];
      setCorrections(next);
      const openCount=next.filter(item=>item.status==='open').length;
      const updated={...manageBank,openCorrectionCount:openCount};
      setManageBank(updated);
      onUnlockPrivateBank?.(updated);
    }catch(err){if(reqId===manageReqRef.current)setError(err.message||'刷新勘误反馈失败');}
    finally{if(reqId===manageReqRef.current)setLoadingCorrections(false);}
  };
  const updateCorrectionStatus=async(item,nextStatus)=>{
    if(!manageBank||busyId)return;
    const reqId=manageReqRef.current;
    const bankId=manageBank.bankId;
    setBusyId('corr-'+item.id);setError('');setNotice('');
    try{
      const result=await api.updatePrivateBankCorrectionStatus(bankId,item.id,nextStatus);
      if(reqId!==manageReqRef.current)return;
      if(!result?.success)throw new Error('更新勘误状态失败');
      const next=corrections.map(row=>row.id===item.id?{...row,status:nextStatus,updatedAt:new Date().toISOString()}:row);
      setCorrections(next);
      const openCount=next.filter(row=>row.status==='open').length;
      const updated={...manageBank,openCorrectionCount:openCount};
      setManageBank(updated);
      onUnlockPrivateBank?.(updated);
      setNotice(nextStatus==='resolved'?'已标记为已处理，记得更新题库 JSON 使修改生效。':nextStatus==='dismissed'?'已忽略该勘误反馈。':'已重新打开该勘误反馈。');
    }catch(err){if(reqId===manageReqRef.current)setError(err.message||'更新勘误状态失败');}
    finally{if(reqId===manageReqRef.current)setBusyId('');}
  };
  const copyCorrectionDetail=async item=>{
    const changes=item.correction?.changes||{};
    const baseline=item.correction?.baseline||{};
    const formatAnswer=(ans)=>{
      if(Array.isArray(ans)&&Array.isArray(baseline.options)&&isObjective(baseline.type)){
        return ans.map(i=>`${String.fromCharCode(65+i)}. ${baseline.options[i]??''}`).join('；');
      }
      return String(ans??'');
    };
    const lines=[
      `题号：${formatDisplayQuestionId(item.questionId)}`,
      `类型：${CORRECTION_TYPES[item.kind]||item.kind}`,
      `提交者：${item.submitter}（题库 v${item.bankVersion}）`,
      item.stem?`原题干：${item.stem}`:'',
      changes.stem?`建议题干：${changes.stem}`:'',
      Array.isArray(changes.options)?`建议选项：\n${changes.options.map((opt,i)=>`${String.fromCharCode(65+i)}. ${opt}`).join('\n')}`:'',
      changes.answer!==undefined?`建议答案：${formatAnswer(changes.answer)}`:'',
      item.original?`原解析：${item.original}`:'',
      changes.explanation?`建议解析：${changes.explanation}`:'',
      item.reason?`勘误理由：${item.reason}`:''
    ].filter(Boolean).join('\n');
    try{await navigator.clipboard.writeText(lines);setNotice('勘误详情已复制，可用于对照修改题库 JSON。');}
    catch{setNotice('剪贴板复制失败，请手动选中复制。');}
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
      manageModalTransition.close(()=>{setManageBank(null);setInvites([]);setGrants([]);});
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
        {isOwner&&<div className="flex shrink-0 items-center gap-1.5">
          {Number(bank.openCorrectionCount)>0&&<button type="button" onClick={e=>openManage(bank,e.currentTarget,'corrections')} className="rounded-full bg-amber-50 px-2 py-1 text-[0.625rem] font-bold text-amber-700 ring-1 ring-inset ring-amber-600/20 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300">勘误 {bank.openCorrectionCount}</button>}
          <span className="rounded-full bg-indigo-50 px-2 py-1 text-[0.625rem] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">创建者</span>
        </div>}
      </div>
      <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{bank.description||bank.category}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={()=>onChange?.(bank.id,!added)} className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300">{added?'移出首页':'添加到首页'}</button>
        {isOwner
          ?<button type="button" onClick={e=>openManage(bank,e.currentTarget)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300">管理与分享</button>
          :<span className="flex items-center justify-center gap-1 rounded-lg bg-slate-50 px-2 py-2 text-[0.6875rem] text-slate-500 dark:bg-slate-800 dark:text-slate-400"><ShieldCheck size={13}/> 已获授权</span>}
      </div>
      {isOwner&&<button type="button" onClick={e=>chooseFile(bank,e.currentTarget)} disabled={uploading} className="mt-2 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"><Upload size={13}/> 更新题库文件</button>}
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
    {pendingUpload&&<PrivateBankUpdatePreviewModal
      key={`${pendingUpload.bankId}-${pendingUpload.version}`}
      pendingUpload={pendingUpload}
      previewWorker={previewWorker}
      uploading={uploading}
      manualMappings={pendingUpload.manualMappings}
      onAddManualMapping={mapping=>updateManualMappings(items=>[...items,mapping])}
      onRemoveManualMapping={newIndex=>updateManualMappings(items=>items.filter(item=>item.newIndex!==newIndex))}
      onToggleManualAnswerChanged={newIndex=>updateManualMappings(items=>items.map(item=>item.newIndex===newIndex?{...item,answerChanged:!item.answerChanged}:item))}
      onClearManualMappings={()=>updateManualMappings(()=>[])}
      onCancel={cancelPendingUpload}
      onConfirm={confirmPendingUpload}
    />}
    {manageBank&&<PrivateBankManageModal
      bank={manageBank}
      activeTab={manageTab}
      onTabChange={setManageTab}
      loading={loadingManage}
      groupedInvites={groupedInvites}
      historyOpen={historyOpen}
      onToggleHistory={()=>setHistoryOpen(v=>!v)}
      inviteType={inviteType}
      onInviteTypeChange={setInviteType}
      maxUses={maxUses}
      onMaxUsesChange={setMaxUses}
      expiresAt={expiresAt}
      onExpiresAtChange={setExpiresAt}
      creatingInvite={creatingInvite}
      onCreateInvite={createInvite}
      newCode={newCode}
      onCopyCode={copyCode}
      onCopyShare={copyShare}
      onShareInvite={shareInvite}
      onRevokeInvite={revokeInvite}
      grants={grants}
      onRevokeGrant={revokeGrant}
      corrections={corrections}
      loadingCorrections={loadingCorrections}
      onRefreshCorrections={refreshCorrections}
      onUpdateCorrectionStatus={updateCorrectionStatus}
      onCopyCorrection={copyCorrectionDetail}
      listing={listing}
      onListingChange={setListing}
      savingListing={savingListing}
      onSaveListing={saveListing}
      onDeleteBank={deleteBank}
      busyId={busyId}
      error={error}
      notice={notice}
      onClose={closeManage}
    />}
  </section>;
}

#!/usr/bin/env node
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {normalizeQuestion} from '../../hfut-quiz_cf/src/utils/communityBankContract.js';

const BACKEND_DIR=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const DATABASE='hfut-db';
const MAX_BYTES=1_750_000;
const BANK_ID=/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
const API_BASE=(process.env.QBANK_API_BASE||'https://worker.junpgle.me/api').replace(/\/+$/,'');
const quote=value=>"'"+String(value).replace(/'/g,"''")+"'";

function parseFlags(values){
  const result={};
  for(let i=0;i<values.length;i++){
    const item=values[i];
    if(!item.startsWith('--'))throw new Error('无法识别参数：'+item);
    const key=item.slice(2);
    result[key]=values[i+1]&&!values[i+1].startsWith('--')?values[++i]:true;
  }
  return result;
}
function requireValue(flags,key){
  const value=flags[key];
  if(typeof value!=='string'||!value.trim())throw new Error('缺少参数 --'+key);
  return value.trim();
}
async function assertPrivateBankBudget(){
  let response;
  try{
    response=await fetch(API_BASE+'/resource-status',{cache:'no-store'});
  }catch(error){
    throw new Error('无法确认当前资源用量，已取消写入以避免超额费用：'+error.message);
  }
  if(!response.ok)throw new Error('资源监控暂时不可用（HTTP '+response.status+'），已取消写入');
  const state=await response.json();
  if(state.monitorReady!==true)throw new Error('资源监控尚未就绪，已取消写入；请等待资源监控完成首次检查');
  const ratio=Math.max(Number(state.actualRatio)||0,Number(state.projectedRatio)||0);
  if(Number(state.level)>=1||ratio>=0.78){
    throw new Error('资源用量已接近 80% 保护线，私有题库管理写入已暂停；不会继续产生 D1 写入');
  }
}
function runSql(sql){
  const dir=mkdtempSync(join(tmpdir(),'qbank-private-bank-'));
  const file=join(dir,'operation.sql');
  try{
    writeFileSync(file,sql+'\n','utf8');
    const command=process.platform==='win32'?'npx.cmd':'npx';
    const result=spawnSync(command,['wrangler','d1','execute',DATABASE,'--remote','--file',file],{
      cwd:BACKEND_DIR,
      encoding:'utf8',
      stdio:'inherit',
      shell:process.platform==='win32'
    });
    if(result.error)throw result.error;
    if(result.status!==0)throw new Error('Wrangler 执行失败，退出码：'+result.status);
  }finally{
    rmSync(dir,{recursive:true,force:true});
  }
}
function prepareBank(bankId,file){
  if(!BANK_ID.test(bankId))throw new Error('--id 只能包含小写字母、数字和连字符，长度不超过 48');
  const source=JSON.parse(readFileSync(resolve(file),'utf8'));
  if(!source||typeof source!=='object'||!Array.isArray(source.lectures)||!Array.isArray(source.questions)||!source.questions.length)throw new Error('JSON 须包含 lectures 和非空 questions 数组');
  const name=String(source.name||'').trim();
  const category=String(source.category||'其他').trim();
  if(!name||name.length>100||category.length>60)throw new Error('题库名称或分类不合法');
  if(source.lectures.length>100||source.questions.length>10000)throw new Error('章节最多 100 个，题目最多 10000 道');
  const chapters=new Map();
  for(const raw of source.lectures){
    const id=Number(raw?.id),chapterName=String(raw?.name||'').trim();
    if(!Number.isSafeInteger(id)||id<=0||!chapterName||chapterName.length>120||chapters.has(id))throw new Error('章节 ID 或名称无效、重复');
    chapters.set(id,chapterName);
  }
  if(!chapters.size)throw new Error('至少需要一个章节');
  const usedIds=new Set();
  const questions=source.questions.map((raw,index)=>{
    if(!raw||typeof raw!=='object')throw new Error('第 '+(index+1)+' 题不是有效对象');
    let lectureId=Number(raw.lectureId);
    if(!Number.isSafeInteger(lectureId)||!chapters.has(lectureId)){
      const byName=[...chapters.entries()].find(([,chapterName])=>chapterName===String(raw.category||'').trim());
      if(byName)lectureId=byName[0];
      else if(chapters.size===1)lectureId=chapters.keys().next().value;
      else throw new Error('第 '+(index+1)+' 题缺少有效 lectureId，且无法按 category 匹配章节');
    }
    const id=raw.id===undefined||raw.id===null||raw.id===''?'PRV-'+bankId+'-Q'+(index+1):String(raw.id);
    const idPrefix='PRV-'+bankId+'-Q';
    if(!id.startsWith(idPrefix)||!/^[1-9][0-9]*$/.test(id.slice(idPrefix.length))||usedIds.has(id))throw new Error('第 '+(index+1)+' 题的 ID 不合法或重复：'+id);
    usedIds.add(id);
    const normalized=normalizeQuestion({...raw,category:chapters.get(lectureId)},index);
    const memoryKeywords=Array.isArray(raw.memoryKeywords)
      ? [...new Set(raw.memoryKeywords.filter(x=>typeof x==='string'&&x.trim()&&x.length<=100))].slice(0,20)
      : undefined;
    return {
      ...normalized,
      id,
      lectureId,
      category:chapters.get(lectureId),
      ...(memoryKeywords?.length?{memoryKeywords}:{}),
      ...(raw.masteryEligible===false?{masteryEligible:false}:{})
    };
  });
  const lectures=[...chapters.entries()].map(([id,chapterName])=>({id,name:chapterName}));
  const payload={schemaVersion:1,lectures,questions};
  const payloadJson=JSON.stringify(payload);
  const payloadBytes=Buffer.byteLength(payloadJson,'utf8');
  if(payloadBytes>MAX_BYTES)throw new Error('题库 JSON 为 '+payloadBytes+' 字节，超过 1,750,000 字节安全上限；请缩减内容');
  const lecturesJson=JSON.stringify(lectures);
  return {
    bankId,
    name,
    shortName:String(source.shortName||name).trim().slice(0,60),
    category,
    description:String(source.description||'邀请码解锁 · 私有题库').trim().slice(0,300),
    icon:String(source.icon||'🔒').trim().slice(0,16),
    questionCount:questions.length,
    lecturesJson,
    payloadJson,
    payloadBytes,
    hash:createHash('sha256').update(payloadJson).digest('hex')
  };
}
function splitUtf8Chunks(value,maxBytes=24000){
  const bytes=Buffer.from(value,'utf8'),chunks=[];
  let start=0;
  while(start<bytes.length){
    let end=Math.min(start+maxBytes,bytes.length);
    while(end<bytes.length&&(bytes[end]&0xC0)===0x80)end--;
    if(end===start)throw new Error('无法安全拆分题库 JSON');
    chunks.push(bytes.subarray(start,end).toString('utf8'));
    start=end;
  }
  return chunks;
}
async function upload(flags){
  await assertPrivateBankBudget();
  const bank=prepareBank(requireValue(flags,'id'),requireValue(flags,'file'));
  const uploadId=randomUUID();
  const chunks=splitUtf8Chunks(bank.payloadJson);
  const statements=[
    "DELETE FROM PrivateBankUploadChunks WHERE created_at < datetime('now','-1 day');",
    'DELETE FROM PrivateBankUploadChunks WHERE upload_id='+quote(uploadId)+';'
  ];
  for(let index=0;index<chunks.length;index++){
    statements.push(
      'INSERT INTO PrivateBankUploadChunks(upload_id,chunk_index,chunk_text) VALUES('+
      quote(uploadId)+','+index+','+quote(chunks[index])+');'
    );
  }
  const assembled="(SELECT group_concat(chunk_text,'' ORDER BY chunk_index) FROM PrivateBankUploadChunks WHERE upload_id="+quote(uploadId)+")";
  statements.push(
    'INSERT INTO PrivateBanks(bank_id,name,short_name,category,description,icon,question_count,version,lectures_json,payload_json,payload_bytes,payload_sha256,is_active) VALUES('+
    [bank.bankId,bank.name,bank.shortName,bank.category,bank.description,bank.icon].map(quote).join(',')+','+
    bank.questionCount+',1,'+quote(bank.lecturesJson)+','+assembled+','+bank.payloadBytes+','+quote(bank.hash)+',1) '+
    'ON CONFLICT(bank_id) DO UPDATE SET name=excluded.name,short_name=excluded.short_name,category=excluded.category,'+
    'description=excluded.description,icon=excluded.icon,question_count=excluded.question_count,version=PrivateBanks.version+1,'+
    'lectures_json=excluded.lectures_json,payload_json=excluded.payload_json,payload_bytes=excluded.payload_bytes,'+
    'payload_sha256=excluded.payload_sha256,is_active=1,updated_at=CURRENT_TIMESTAMP;'
  );
  statements.push('DELETE FROM PrivateBankUploadChunks WHERE upload_id='+quote(uploadId)+';');
  runSql(statements.join('\n'));
  console.log('已上传私有题库：'+bank.name+'（'+bank.bankId+'），共 '+bank.questionCount+' 题，'+bank.payloadBytes+' 字节。');
}
async function createInvite(flags){
  await assertPrivateBankBudget();
  const bankId=requireValue(flags,'bank');
  if(!BANK_ID.test(bankId))throw new Error('--bank 格式不正确');
  const maxUses=flags['max-uses']===undefined?null:Number(flags['max-uses']);
  if(maxUses!==null&&(!Number.isSafeInteger(maxUses)||maxUses<1))throw new Error('--max-uses 须为正整数');
  let expiresAt=null;
  if(flags['expires-at']!==undefined){
    const timestamp=Date.parse(String(flags['expires-at']));
    if(!Number.isFinite(timestamp))throw new Error('--expires-at 须为有效日期，例如 2027-01-01T00:00:00Z');
    expiresAt=new Date(timestamp).toISOString();
  }
  const code='QB-'+randomBytes(16).toString('hex').toUpperCase();
  const codeHash=createHash('sha256').update(code).digest('hex');
  const inviteId=randomUUID();
  const sql='INSERT INTO PrivateInviteCodes(invite_id,bank_id,code_hash,max_uses,expires_at) VALUES('+
    [inviteId,bankId,codeHash].map(quote).join(',')+','+(maxUses===null?'NULL':String(maxUses))+','+(expiresAt===null?'NULL':quote(expiresAt))+');';
  runSql(sql);
  console.log('邀请码已创建（只显示这一次，请妥善保存）：\n'+code);
  console.log('题库：'+bankId+'；兑换次数：'+(maxUses===null?'不限':maxUses)+'；过期时间：'+(expiresAt||'永不过期'));
}
async function revokeInvite(flags){
  await assertPrivateBankBudget();
  const code=requireValue(flags,'code').replace(/\s+/g,'').toUpperCase();
  if(!/^QB-[A-F0-9]{32}$/.test(code))throw new Error('邀请码格式不正确');
  const hash=createHash('sha256').update(code).digest('hex');
  runSql('UPDATE PrivateInviteCodes SET revoked_at=CURRENT_TIMESTAMP WHERE code_hash='+quote(hash)+' AND revoked_at IS NULL;');
  console.log('已提交邀请码撤销操作。');
}
async function revokeUser(flags){
  await assertPrivateBankBudget();
  const bankId=requireValue(flags,'bank'),userId=Number(requireValue(flags,'user-id'));
  if(!BANK_ID.test(bankId)||!Number.isSafeInteger(userId)||userId<=0)throw new Error('--bank 或 --user-id 不合法');
  runSql('UPDATE PrivateBankGrants SET revoked_at=CURRENT_TIMESTAMP WHERE bank_id='+quote(bankId)+' AND user_id='+userId+' AND revoked_at IS NULL;');
  console.log('已提交用户私有题库权限撤销操作。');
}
async function setBankActive(flags,active){
  await assertPrivateBankBudget();
  const bankId=requireValue(flags,'bank');
  if(!BANK_ID.test(bankId))throw new Error('--bank 格式不正确');
  runSql('UPDATE PrivateBanks SET is_active='+ (active?1:0)+',updated_at=CURRENT_TIMESTAMP WHERE bank_id='+quote(bankId)+';');
  console.log((active?'已启用':'已停用')+'私有题库：'+bankId);
}
async function listBanks(){
  await assertPrivateBankBudget();
  runSql('SELECT bank_id,name,question_count,version,payload_bytes,is_active,updated_at FROM PrivateBanks ORDER BY updated_at DESC;');
}
function help(){
  console.log([
    'Qbank 私有题库管理（在 hfut-backend 目录运行）',
    '',
    '  npm run private-banks -- upload --id os-final --file ./private/os-final.json',
    '  npm run private-banks -- invite --bank os-final --max-uses 30 --expires-at 2027-01-01T00:00:00Z',
    '  npm run private-banks -- invite --bank os-final',
    '  npm run private-banks -- revoke-invite --code QB-<32位十六进制>',
    '  npm run private-banks -- revoke-user --bank os-final --user-id 123',
    '  npm run private-banks -- disable --bank os-final',
    '  npm run private-banks -- enable --bank os-final',
    '  npm run private-banks -- list',
    '',
    'JSON 格式：name、category、description、icon、shortName、lectures、questions。',
    '每道题须包含 type、question、options、answer（或 rawAnswer）和 lectureId。',
    '题库正文最多 1,750,000 UTF-8 字节；上传时临时分块，完成后完整存储为 D1 一行。'
  ].join('\n'));
}

async function main(){
  const command=process.argv[2];
  const flags=parseFlags(process.argv.slice(3));
  if(command==='upload')await upload(flags);
  else if(command==='invite')await createInvite(flags);
  else if(command==='revoke-invite')await revokeInvite(flags);
  else if(command==='revoke-user')await revokeUser(flags);
  else if(command==='disable')await setBankActive(flags,false);
  else if(command==='enable')await setBankActive(flags,true);
  else if(command==='list')await listBanks();
  else help();
}
main().catch(error=>{
  console.error('操作失败：'+error.message);
  process.exitCode=1;
});

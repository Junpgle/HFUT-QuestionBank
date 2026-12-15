import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createPrivateBankWorker} from './privateBankWorkerClient.js';
import {toPrivateQuestionReference} from './privateBankReferences.js';

const OriginalWorker=globalThis.Worker;
class MockWorker{
  static instances=[];
  constructor(url,options){this.url=url;this.options=options;this.listeners={};this.messages=[];this.terminated=false;MockWorker.instances.push(this);}
  addEventListener(type,listener){this.listeners[type]=listener;}
  postMessage(message){
    this.messages.push(message);
    if(message.id===0)return;
    queueMicrotask(()=>this.listeners.message?.({data:{id:message.id,success:true,data:{operation:message.type,bankId:message.bankId,payload:message.payload}}}));
  }
  terminate(){this.terminated=true;}
}
globalThis.Worker=MockWorker;

test('private bank client routes read, decrypt and question operations through a module Worker',async()=>{
  const client=createPrivateBankWorker('bank-a');
  const worker=MockWorker.instances.at(-1);
  assert.equal(worker.options.type,'module');
  assert.equal(worker.options.name,'qbank-private-bank');
  const session=await client.createReadSession();
  assert.equal(session.operation,'createReadSession');
  assert.equal(worker.messages[0].bankId,'bank-a');
  const encryptedResponse={ciphertext:'only-ciphertext'};
  const loaded=await client.load(encryptedResponse);
  assert.equal(loaded.operation,'load');
  assert.deepEqual(worker.messages[1].payload.response,encryptedResponse);
  const question=await client.getQuestion('PRV-bank-a-Q1');
  assert.equal(question.operation,'getQuestion');
  assert.equal(worker.messages[2].payload.questionId,'PRV-bank-a-Q1');
  const group=await client.similarGroup('PRV-bank-a-Q1');
  assert.equal(group.operation,'similarGroup');
  assert.equal(worker.messages[3].payload.questionId,'PRV-bank-a-Q1');
  const groups=await client.similarGroups();
  assert.equal(groups.operation,'similarGroups');
  assert.equal(worker.messages[4].type,'similarGroups');
  client.dispose();
  assert.equal(worker.terminated,true);
});

test('private bank client exposes device proof and lightweight offline lease renewal',async()=>{
  const client=createPrivateBankWorker('bank-lease');
  const worker=MockWorker.instances.at(-1);
  const device=await client.getOfflineDeviceInfo(7);
  assert.equal(device.operation,'offlineDeviceInfo');
  assert.equal(device.payload.userId,7);
  const lease={token:'signed-lease'};
  const result=await client.refreshOfflineLease({userId:7,version:3,offlineLease:lease});
  assert.equal(result.operation,'refreshOfflineLease');
  assert.equal(result.payload.userId,7);
  assert.equal(result.payload.version,3);
  assert.deepEqual(result.payload.offlineLease,lease);
  client.dispose();
  assert.equal(worker.terminated,true);
});

test('disposing the private Worker rejects pending calls and prevents reuse',async()=>{
  const client=createPrivateBankWorker('bank-b');
  const pending=client.getQuestion('PRV-bank-b-Q1');
  client.dispose();
  await assert.rejects(pending,/已关闭/);
  await assert.rejects(client.getQuestion('PRV-bank-b-Q2'),/已关闭/);
});

test('private question plaintext is owned by the Worker and not the App bank state',async()=>{
  const [app,worker,browse,smart,client,searchPanel,compare,lazyQuestion,copyProtection]=await Promise.all([
    readFile(new URL('../App.jsx',import.meta.url),'utf8'),
    readFile(new URL('./privateBank.worker.js',import.meta.url),'utf8'),
    readFile(new URL('../components/QuestionBankBrowse.jsx',import.meta.url),'utf8'),
    readFile(new URL('../components/SmartLearning.jsx',import.meta.url),'utf8'),
    readFile(new URL('./privateBankWorkerClient.js',import.meta.url),'utf8'),
    readFile(new URL('../components/DashboardSearchPanel.jsx',import.meta.url),'utf8'),
    readFile(new URL('../components/QuestionCompare.jsx',import.meta.url),'utf8'),
    readFile(new URL('./useLazyPrivateQuestion.js',import.meta.url),'utf8'),
    readFile(new URL('./privateQuestionCopy.js',import.meta.url),'utf8')
  ]);
  assert.match(worker,/createPrivateBankReadSession/);
  assert.match(worker,/active\.session\.decrypt\(response\)/);
  assert.match(worker,/decryptPrivateBankResponse\(bankId,response,record\.privateKey/);
  assert.match(worker,/savePrivateBankOfflinePackage/);
  assert.match(worker,/if\(type==='offlineDeviceInfo'\)/);
  assert.match(worker,/if\(type==='refreshOfflineLease'\)/);
  assert.match(worker,/Number\(cachedResponse\?\.version\)!==serverVersion/);
  assert.match(worker,/searchQuestionBank/);
  assert.match(worker,/groupSimilarQuestions/);
  assert.match(worker,/if\(type==='similarGroups'\)return getSimilarGroups\(entry\)/);
  assert.match(worker,/if\(type==='similarGroup'\)/);
  assert.match(worker,/orderQuestionsBySimilarity\(picked\)/);
  assert.match(client,/similarGroups:.*call\('similarGroups'\)/);
  assert.match(client,/similarGroup:questionId=>call\('similarGroup'/);
  assert.match(app,/createPrivateBankWorker/);
  assert.doesNotMatch(app,/createPrivateBankReadSession|parsePrivateBank/);
  const offlineFirstIndex=app.indexOf('await loadPrivateBankOfflineFirst({');
  const readyIndex=app.indexOf("setAllQuestionBank({});setBankStatus('ready');",offlineFirstIndex);
  const renewalIndex=app.indexOf('api.refreshPrivateBankOfflineLease(subject.bankId,device)',offlineFirstIndex);
  assert.ok(offlineFirstIndex>=0);
  assert.ok(readyIndex>offlineFirstIndex);
  assert.ok(renewalIndex>readyIndex);
  assert.match(app,/if\(usedOffline\)\{[\s\S]*?void \(async\(\)=>\{/);
  assert.match(app,/api\.refreshPrivateBankOfflineLease\(subject\.bankId,device\)/);
  assert.match(app,/worker\.refreshOfflineLease/);
  assert.match(app,/完整明文仅驻留独立 Worker/);
  assert.match(app,/privateActiveQuestionId/);
  assert.match(browse,/provider\.browse/);
  assert.match(browse,/provider\.getQuestion\(row\.q\.id\)/);
  assert.match(browse,/IntersectionObserver/);
  assert.doesNotMatch(browse,/provider\.getQuestions\(/);
  assert.match(browse,/data-virtualized="true"/);
  assert.match(browse,/visibleDisplay\.map/);
  assert.match(browse,/BROWSE_OVERSCAN/);
  assert.match(browse,/rootMargin:'320px 0px'/);
  assert.match(browse,/document\.addEventListener\('copy',protectClipboard,true\)/);
  assert.match(browse,/event\.clipboardData\?\.setData\('text\/plain',noise\)/);
  const browseHandler=worker.slice(worker.indexOf("if(type==='browse')"),worker.indexOf("if(type==='eligibleLearning')"));
  assert.match(browseHandler,/rows:display\.map/);
  assert.match(browseHandler,/id:row\.q\.id/);
  assert.doesNotMatch(browseHandler,/question:q\.question|options:q\.options|explanation:q\.explanation/);
  assert.match(smart,/privateBankSummary\?\.questions/);
  assert.match(smart,/privateBankProvider\.similarGroups\(\)/);
  assert.match(smart,/orderIdsBySimilarGroups/);
  assert.match(smart,/similarGroupSize/);
  assert.match(compare,/privateBankProvider\.similarGroup\(current\.id\)/);
  assert.match(compare,/异同点对比/);
  const searchHandler=worker.slice(worker.indexOf("if(type==='search')"),worker.indexOf("if(type==='related')"));
  const relatedHandler=worker.slice(worker.indexOf("if(type==='related')"),worker.indexOf("if(type==='browse')"));
  assert.match(searchHandler,/return results\.map\(reference\)/);
  assert.match(relatedHandler,/question:reference\(question\)/);
  assert.doesNotMatch(worker,/if\(type==='getQuestions'\)|if\(type==='getQuestionSummaries'\)/);
  assert.doesNotMatch(client,/getQuestions:|getQuestionSummaries:/);
  assert.match(searchPanel,/useLazyPrivateQuestion/);
  assert.match(searchPanel,/blockPrivateQuestionCopy/);
  assert.match(compare,/useLazyPrivateQuestion/);
  assert.match(compare,/blockPrivateQuestionCopy/);
  assert.match(smart,/useLazyPrivateQuestion/);
  assert.doesNotMatch(smart,/getQuestions\(/);
  assert.match(lazyQuestion,/provider\.getQuestion\(questionId\)/);
  assert.match(lazyQuestion,/IntersectionObserver/);
  assert.match(copyProtection,/clipboardData\?\.setData\('text\/plain',noise\)/);
});


test('private question references never expose question plaintext',()=>{
  const question={id:'PRV-bank-a-Q1',type:'single',category:'第一章',lectureId:1,masteryEligible:true,question:'完整题干不应离开 Worker',options:['选项A','选项B'],rawAnswer:[0],explanation:'完整解析不应离开 Worker',memoryKeywords:['关键词']};
  const reference=toPrivateQuestionReference(question,true);
  assert.deepEqual(reference,{id:question.id,type:question.type,category:question.category,lectureId:question.lectureId,masteryEligible:true,validForCram:true});
  for(const field of ['question','options','rawAnswer','explanation','memoryKeywords'])assert.equal(Object.hasOwn(reference,field),false);
});


test('smart learning does not render stale private question data without its matching task',async()=>{
  const smart=await readFile(new URL('../components/SmartLearning.jsx',import.meta.url),'utf8');
  assert.match(smart,/const displayQ=displayTask\?\(privateBankProvider\?/);
  assert.match(smart,/privateDisplayQuestion\?\.id===displayTask\.id\?privateDisplayQuestion:null/);
  assert.match(smart,/inspectedQ\|\|viewing\?\.q\|\|q/);
  assert.match(smart,/const questionMotionKey=q&&task\?/);
  assert.match(smart,/\{q&&task\?\(/);
});

test('private ranking lazily loads visible question text through the Worker',async()=>{
  const [app,ranking]=await Promise.all([
    readFile(new URL('../App.jsx',import.meta.url),'utf8'),
    readFile(new URL('../components/RankingPage.jsx',import.meta.url),'utf8')
  ]);
  assert.equal(app.includes('provider.getQuestionSummaries'),false);
  assert.ok(app.includes('privateBankProvider={isPrivateRanking?activePrivateBankProvider:null}'));
  assert.ok(ranking.includes('useLazyPrivateQuestion'));
  assert.ok(ranking.includes('blockPrivateQuestionCopy'));
  assert.ok(ranking.includes('question?.question'));
  assert.ok(ranking.includes('scrollRootRef'));
});

test.after(()=>{
  if(OriginalWorker===undefined)delete globalThis.Worker;
  else globalThis.Worker=OriginalWorker;
});

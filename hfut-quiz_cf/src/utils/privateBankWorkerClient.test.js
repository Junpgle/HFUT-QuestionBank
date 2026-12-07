import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createPrivateBankWorker} from './privateBankWorkerClient.js';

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
  const summaries=await client.getQuestionSummaries(['PRV-bank-a-Q1']);
  assert.equal(summaries.operation,'getQuestionSummaries');
  assert.deepEqual(worker.messages[3].payload.questionIds,['PRV-bank-a-Q1']);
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
  const [app,worker,browse,smart]=await Promise.all([
    readFile(new URL('../App.jsx',import.meta.url),'utf8'),
    readFile(new URL('./privateBank.worker.js',import.meta.url),'utf8'),
    readFile(new URL('../components/QuestionBankBrowse.jsx',import.meta.url),'utf8'),
    readFile(new URL('../components/SmartLearning.jsx',import.meta.url),'utf8')
  ]);
  assert.match(worker,/createPrivateBankReadSession/);
  assert.match(worker,/session\.decrypt\(payload\.response\)/);
  assert.match(worker,/searchQuestionBank/);
  assert.match(worker,/groupSimilarQuestions/);
  const summaryHandler=worker.slice(worker.indexOf("if(type==='getQuestionSummaries')"),worker.indexOf("if(type==='selectQuiz')"));
  assert.match(summaryHandler,/question:question\.question/);
  assert.doesNotMatch(summaryHandler,/options:|answer:|explanation:/);
  assert.match(app,/createPrivateBankWorker/);
  assert.doesNotMatch(app,/createPrivateBankReadSession|parsePrivateBank/);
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
});

test.after(()=>{
  if(OriginalWorker===undefined)delete globalThis.Worker;
  else globalThis.Worker=OriginalWorker;
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {SMART_ACADEMY_BANKS,parseSmartAcademyBank} from './smartAcademyBanks.js';
import {getQuestionSubjectId} from './questionId.js';

const repoRoot=fileURLToPath(new URL('../../../',import.meta.url));
const bankPath='hfut-quiz_cf/public/hgdmy-xigai.json';
const legacyCommit='34ba2918b44fcaa6f904feb4fc9d59f91423bc8d';
const legacy=JSON.parse(execFileSync('git',['show',legacyCommit+':'+bankPath],{cwd:repoRoot,encoding:'utf8'}));
const current=JSON.parse(readFileSync(new URL('../../public/hgdmy-xigai.json',import.meta.url),'utf8'));

test('习概扩容保留原450题身份与进度键，并明确标记127道新增题',()=>{
  assert.equal(legacy.length,450,'历史基线应为原450题');
  assert.equal(current.length,577,'新版题库应为577题');
  const legacyById=new Map(legacy.map(q=>[q.id,q]));
  const currentById=new Map(current.map(q=>[q.id,q]));
  assert.equal(legacyById.size,450,'旧题 ID 必须唯一');
  assert.equal(currentById.size,577,'新版题 ID 必须唯一');

  // 普通刷题进度、历史、错题、收藏、掌握和连续答对均以 HGD-XIGAI-Qn 为键。
  // 原题 ID 不变，就不需要重写用户的云端或本地进度记录。
  for(const old of legacy){
    const next=currentById.get(old.id);
    assert.ok(next,'旧题不能丢失：'+old.id);
    for(const field of ['type','question','options','answer']){
      assert.deepEqual(next[field],old[field],old.id+' 的 '+field+' 不应因扩容而变化');
    }
    assert.notEqual(next.isNew,true,'原有题目不能被误标为新增：'+old.id);
  }

  const added=current.filter(q=>!legacyById.has(q.id));
  const addedNumbers=added.map(q=>Number(String(q.id).replace(/^Q/,''))).sort((a,b)=>a-b);
  assert.equal(added.length,127,'应恰好新增127题');
  assert.deepEqual(addedNumbers,Array.from({length:127},(_,i)=>i+451));
  assert.ok(added.every(q=>q.isNew===true),'Q451–Q577 必须全部带新增标记');

  const course=SMART_ACADEMY_BANKS.find(item=>item.id==='hgdmy-xigai');
  assert.ok(course,'习概题库配置必须存在');
  assert.equal(course.id,'hgdmy-xigai','题库 subject ID 必须保持不变，否则会导致整库进度断链');
  const parsed=Object.values(parseSmartAcademyBank(current,{...course,smartAcademySlug:course.slug})).flat();
  assert.equal(parsed.length,577,'解析后不能丢题');
  const parsedBySourceId=new Map(parsed.map(q=>[q.sourceId,q]));
  for(const old of legacy){
    const question=parsedBySourceId.get(old.id);
    assert.ok(question,'旧题必须继续被解析：'+old.id);
    assert.equal(question.id,'HGD-XIGAI-'+old.id,'旧题云端进度 ID 必须保持不变：'+old.id);
    assert.equal(getQuestionSubjectId(question.id),course.id,'旧题必须仍归属原题库：'+old.id);
    assert.notEqual(question.isNew,true,'旧题解析结果不能显示新增标记：'+old.id);
  }
  for(const addedQuestion of added){
    const question=parsedBySourceId.get(addedQuestion.id);
    assert.ok(question,'新增题必须被解析：'+addedQuestion.id);
    assert.equal(getQuestionSubjectId(question.id),course.id,'新增题必须归属原题库：'+addedQuestion.id);
    assert.equal(question.isNew,true,'新增标记必须传递到前端题目对象：'+addedQuestion.id);
  }
});

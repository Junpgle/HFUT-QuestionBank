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


test('共同体概论290题完整加载，判断题数组答案不再被二次包装',()=>{
  const raw=JSON.parse(readFileSync(new URL('../../public/hgdmy-gongtongti.json',import.meta.url),'utf8'));
  assert.equal(raw.length,290,'共同体原始 JSON 应为290题');
  const course=SMART_ACADEMY_BANKS.find(item=>item.id==='hgdmy-gongtongti');
  assert.ok(course,'共同体题库配置必须存在');
  assert.equal(course.questionCount,290,'题库配置题量应与原始 JSON 一致');
  const parsed=Object.values(parseSmartAcademyBank(raw,{...course,smartAcademySlug:course.slug})).flat();
  assert.equal(parsed.length,290,'解析后必须保留全部290题');
  const sourceById=new Map(raw.map(q=>[q.id,q]));
  for(const question of parsed){
    const source=sourceById.get(question.sourceId);
    assert.ok(source,'解析题目必须能对应原始题：'+question.sourceId);
    if(source.type==='judge') assert.deepEqual(question.rawAnswer,Array.isArray(source.answer)?source.answer:[source.answer],'判断题答案必须规范为一层数组：'+source.id);
    assert.ok(!question.rawAnswer.some(Array.isArray),'rawAnswer 不得出现嵌套数组：'+source.id);
  }
  const judgments=parsed.filter(q=>q.type==='judgment');
  assert.ok(judgments.length>=11,'应覆盖新增的判断题');
  assert.ok(judgments.every(q=>q.rawAnswer.length===1&&Number.isInteger(q.rawAnswer[0])&&q.rawAnswer[0]>=0&&q.rawAnswer[0]<=1));
});

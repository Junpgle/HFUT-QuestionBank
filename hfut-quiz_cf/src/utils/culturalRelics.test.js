import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCulturalRelicsJson, RELICS_SUBJECT_ID } from './culturalRelics.js';
import { getQuestionSubjectId, normalizeQuestionId } from './questionId.js';
import { splitMemoryKeywords, remarkMemoryKeywords } from './memoryKeywords.js';
import { SUBJECTS } from '../config/quizConfig.js';

const source = JSON.parse(readFileSync(new URL('../../public/cultural-relics.json', import.meta.url), 'utf8'));

test('built-in relics bank retains all 255 source questions and answers', () => {
  const bank = parseCulturalRelicsJson(source);
  const questions = bank[1];
  assert.equal(questions.length, 255);
  assert.deepEqual(questions.reduce((counts,q) => ({...counts,[q.type]:(counts[q.type]||0)+1}),{}),
    {single:126,multiple:20,fill:9,judgment:95,big:5});
  assert.equal(new Set(questions.map(q=>q.id)).size,255);
  for (const [i,q] of questions.entries()) {
    const src=source[i];
    assert.equal(q.id,'RELICS-'+(i+1));
    assert.equal(normalizeQuestionId(q.id),q.id);
    assert.equal(getQuestionSubjectId(q.id),RELICS_SUBJECT_ID);
    assert.equal(q.question,src.question);
    assert.equal(q.explanation,src.explanation);
    assert.ok(q.explanation.trim());
    if(!src.explanationCorrection)assert.deepEqual(q.memoryKeywords,src.memoryKeywords);
    else assert.equal(q.explanationCorrection.contributor,src.explanationCorrection.contributor);
    assert.ok(q.memoryKeywords.length>=(src.explanationCorrection?1:2),`missing keywords in ${q.id}`);
    assert.equal(new Set(q.memoryKeywords).size,q.memoryKeywords.length);
    for(const k of q.memoryKeywords)assert.ok([q.question,q.explanation,...q.rawAnswer.map(i=>q.options[i])].some(f=>f.includes(k)),`${q.id}: ${k}`);
    if(q.type==='single'||q.type==='multiple')for(const idx of q.rawAnswer)assert.ok(splitMemoryKeywords(q.options[idx],q.memoryKeywords).some(p=>p.highlight),`${q.id}: answer missing highlight`);
    if (q.type==='judgment') assert.equal(q.rawAnswer[0],src.answer?0:1);
    else if (q.type==='fill'||q.type==='big') assert.deepEqual(q.options,[src.answer]);
    else {
      assert.deepEqual(q.options,src.options);
      assert.deepEqual(q.rawAnswer,src.answer);
    }
  }
  const subject=SUBJECTS.find(s=>s.id===RELICS_SUBJECT_ID);
  assert.equal(subject.name,'文物精品与中华文明');
  assert.equal(subject.isCustom,undefined);
  assert.deepEqual(subject.getChapters(bank),[{id:1,name:'全部题目'}]);
  assert.equal(getQuestionSubjectId('L1-0'),'innovation');
  assert.equal(getQuestionSubjectId('MG-1'),'maogai');
  assert.equal(getQuestionSubjectId('ENG-CUL-1'),'english-culture');
  assert.equal(getQuestionSubjectId('HGD-MG-1'),'hgdmy-maogai');
});


test('includes the newly exported guqin aliases question',()=>{
  const q=source.find(q=>q.question==='古琴还有哪些别称');
  assert.ok(q);
  assert.equal(q.type,'multiple');
  assert.deepEqual(q.options,['七弦琴','古筝','瑶琴','玉琴']);
  assert.deepEqual(q.answer,[0,2,3]);
  assert.ok(q.explanation.includes('七弦琴、瑶琴、玉琴'));
  assert.deepEqual(q.memoryKeywords,['古琴','七弦琴','瑶琴','玉琴']);
});

test('invalid source answers fail instead of guessing',()=>{
  assert.throws(()=>parseCulturalRelicsJson([{...source[0],answer:[99]}]),/答案下标无效/);
  const judge=source.find(q=>q.type==='judgment');
  assert.throws(()=>parseCulturalRelicsJson([{...judge,answer:'错'}]),/布尔值/);
});

test('keyword matching preserves all text, handles overlaps and literal punctuation',()=>{
 const text='《诗经·小雅·斯干》与《诗经》、2/3、a+b';
 const parts=splitMemoryKeywords(text,['诗经','诗经·小雅·斯干','2/3','a+b','']);
 assert.equal(parts.map(x=>x.text).join(''),text);
 assert.deepEqual(parts.filter(p=>p.highlight).map(p=>p.text),['诗经·小雅·斯干','诗经','2/3','a+b']);
 assert.deepEqual(splitMemoryKeywords(text,[]),[{text,highlight:false}]);
});
test('markdown highlights text but never touches link targets or code',()=>{
 const tree={type:'root',children:[{type:'paragraph',children:[{type:'text',value:'正确词组与'},{type:'link',url:'https://example.com/正确词组',children:[{type:'text',value:'正确词组'}]},{type:'inlineCode',value:'正确词组'}]}]};
 remarkMemoryKeywords({keywords:['正确词组']})(tree);
 const [mark,tail,link,code]=tree.children[0].children;
 assert.equal(mark.data.hName,'mark');
 assert.equal(mark.children[0].value,'正确词组');
 assert.equal(tail.value,'与');
 assert.equal(link.children[0].type,'text');
 assert.equal(link.url,'https://example.com/正确词组');
 assert.equal(code.value,'正确词组');
});

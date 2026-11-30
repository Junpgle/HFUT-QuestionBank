import test from 'node:test';
import assert from 'node:assert/strict';
import {searchQuestionBank,defaultSearchFilters,recommendRelatedQuestions,matchingOptions} from './questionSearch.js';
const bank=[
{id:'1',question:'商代青铜器四羊方尊属于哪个时代？',options:['商代','周代铜器'],rawAnswer:[0],type:'single',category:'青铜器',lectureId:1,memoryKeywords:['四羊方尊','商代']},
{id:'2',question:'四羊方尊是哪个时期的青铜礼器？',options:['商代','秦代'],rawAnswer:[0],type:'single',category:'青铜器',lectureId:1},
{id:'3',question:'周代铜器的代表是什么？',options:['周代铜器','石器'],rawAnswer:[0],type:'single',category:'青铜器',lectureId:1},
{id:'4',question:'英国议会有什么职能？',options:['立法','外交'],rawAnswer:[0],type:'multiple',category:'政治',lectureId:2,explanation:'议会监督政府'}
];
test('shared search matches all fields and honors filters',()=>{
 const f=defaultSearchFilters();
 assert.deepEqual(searchQuestionBank(bank,'议会监督',f).map(q=>q.id),['4']);
 assert.deepEqual(searchQuestionBank(bank,'秦代',f).map(q=>q.id),['2']);
 assert.deepEqual(searchQuestionBank(bank,'外交',f).map(q=>q.id),['4']);
 assert.deepEqual(matchingOptions(bank[1],'秦代'),['秦代']);
 assert.deepEqual(matchingOptions(bank[1],'  '),[]);
 assert.deepEqual(searchQuestionBank(bank,'商代',{...f,lectureId:1,includeUnanswered:false},new Set(['2'])).map(q=>q.id),['2']);
 assert.deepEqual(searchQuestionBank(bank,'',{...f,onlyFavorites:true},new Set(),new Set(['3'])).map(q=>q.id),['3']);
 assert.deepEqual(searchQuestionBank(bank,'商代',{...f,includeAnswered:false,includeUnanswered:false}),[]);
});
test('recommendations exclude current and unrelated questions, identify distractor overlap',()=>{
 const related=recommendRelatedQuestions(bank[0],bank);
 assert.ok(related.some(x=>x.question.id==='2'));
 assert.ok(related.some(x=>x.question.id==='3'&&x.reason.includes('干扰项')));
 assert.ok(related.every(x=>!['1','4'].includes(x.question.id)));
});

test('actual wrong selection outranks other distractors, including two-character names',()=>{
 const current={id:'a',question:'谁发现山东黑陶文化？',options:['吴金鼎','李济','安德森'],rawAnswer:[0],type:'single'};
 const other={id:'b',question:'山东黑陶文化相关研究人物是谁？',options:['安德森','吴金鼎'],rawAnswer:[0],type:'single'};
 const match={id:'c',question:'某考古工作主持人是谁？',options:['梁思永','李济'],rawAnswer:[1],type:'single'};
 const unstudied={...match,id:'d',question:'另一道示例题'};
 const onlyDistractor={id:'e',question:'某研究者是谁？',options:['李济','其他人物'],rawAnswer:[1],type:'single'};
 const pool=[current,other,match,unstudied,onlyDistractor];
 const ranked=recommendRelatedQuestions(current,pool,1,{selectedIndices:[1],brushedIds:new Set(['c'])});
 assert.equal(ranked[0].question.id,'c');
 assert.equal(ranked[0].matched,true);
 assert.ok(ranked[0].reason.includes('李济'));
 assert.ok(recommendRelatedQuestions(current,pool).some(x=>x.question.id==='c'));
 assert.ok(recommendRelatedQuestions(match,pool).some(x=>x.question.id==='a'));
 assert.ok(recommendRelatedQuestions(current,pool,5,{selectedIndices:[0]}).every(x=>!x.matched));
 assert.ok(recommendRelatedQuestions(current,pool,5,{selectedIndices:[1]}).filter(x=>x.matched).every(x=>['c','d'].includes(x.question.id)));
});
test('multiple-choice only matches incorrectly selected options, not correct choices',()=>{
 const q={id:'m',question:'例题',options:['吴金鼎','李济','梁思永'],rawAnswer:[0,2],type:'multiple'};
 const p=['吴金鼎','李济','梁思永'].map((name,i)=>({id:'n'+i,question:'人物示例'+i,options:[name,'其他'],rawAnswer:[0],type:'single'}));
 const ranked=recommendRelatedQuestions(q,p,5,{selectedIndices:[0,1]});
 assert.deepEqual(ranked.filter(x=>x.matched).map(x=>x.question.id),['n1']);
});

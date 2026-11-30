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

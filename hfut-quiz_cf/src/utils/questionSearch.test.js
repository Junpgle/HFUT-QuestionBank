import test from 'node:test';
import assert from 'node:assert/strict';
import {searchQuestionBank,defaultSearchFilters,recommendRelatedQuestions,matchingOptions,orderedSimilarQuestionGroups,orderQuestionsBySimilarity,parseSearchTerms,matchesSearchKeyword} from './questionSearch.js';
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

test('historical confusion survives days, correct attempts, duplicate sync and works both ways',()=>{
 const a={id:'a',question:'谁发现山东黑陶文化？',options:['吴金鼎','李济','安德森'],rawAnswer:[0],type:'single'};
 const b={id:'b',question:'某考古研究主持人是谁？',options:['梁思永','李济'],rawAnswer:[1],type:'single'};
 const c={id:'c',question:'另一项研究由谁主持？',options:['安德森','梁思永'],rawAnswer:[0],type:'single'};
 const h=(id,questionId,userAnswer,timestamp,extra={})=>({id,questionId,userAnswer,timestamp,action:'answer',isCorrect:false,...extra});
 const old=h('1','a','B','2026-11-25T08:00:00Z');
 const history=[old,old,h('2','a','B','2026-11-26T08:00:00Z',{source:'smart-learning',objectiveCorrect:false}),h('3','a','C','2026-11-27T08:00:00Z'),h('4','a','A','2026-11-28T08:00:00Z',{isCorrect:true}),h('5','a','忘记了','2026-11-29T08:00:00Z'),h('6','a','B','2026-11-29T09:00:00Z',{objectiveCorrect:true})];
 const ranked=recommendRelatedQuestions(a,[a,b,c],5,{attemptHistory:history});
 assert.equal(ranked[0].question.id,'b');
 assert.equal(ranked[0].historicalCount,2);
 assert.ok(ranked[0].reason.includes('李济'));
 assert.equal(ranked[1].historicalCount,1);
 const reverse=recommendRelatedQuestions(b,[a,b,c],5,{attemptHistory:history})[0];
 assert.equal(reverse.question.id,'a');
 assert.equal(reverse.historicalCount,2);
 assert.ok(reverse.reason.includes('此题曾错选'));
 assert.equal(recommendRelatedQuestions(a,[a,b,c],5,{selectedIndices:[2],attemptHistory:history})[0].question.id,'c');
});
test('stored wrong option text takes precedence over letters after reordering',()=>{
 const a={id:'a',question:'发现者是谁？',options:['李济','吴金鼎','安德森'],rawAnswer:[1],type:'single'};
 const b={id:'b',question:'另一位研究者是谁？',options:['李济'],rawAnswer:[0],type:'single'};
 const base={questionId:'a',action:'answer',isCorrect:false,timestamp:'2026-11-25T08:00:00Z',userAnswer:'B'};
 const history=[{...base,id:'1',wrongOptionTexts:['李济']},{...base,id:'2',wrongOptionTexts:['吴金鼎']},{...base,id:'3',userAnswer:'A',questionTitle:'旧题干'}];
 assert.equal(recommendRelatedQuestions(a,[a,b],5,{attemptHistory:history})[0].historicalCount,1);
 assert.equal(recommendRelatedQuestions(a,[a,b],5,{attemptHistory:[]})[0].historicalCount,0);
});


test('study grouping clusters the same knowledge point while keeping unrelated questions apart',()=>{
 const bank=[
  {id:'peterson-a',question:'Peterson 算法中 flag 数组如何使用？',options:['标记进入临界区','标记退出临界区'],rawAnswer:[0],type:'single',category:'进程同步',memoryKeywords:['Peterson算法','临界区','flag数组']},
  {id:'banker',question:'银行家算法如何避免死锁？',options:['安全性算法','资源分配图'],rawAnswer:[0],type:'single',category:'死锁',memoryKeywords:['银行家算法','死锁避免']},
  {id:'peterson-b',question:'两个进程采用 Peterson 方案时，怎样声明进入临界区？',options:['设置自己的标志','释放资源'],rawAnswer:[0],type:'single',category:'进程同步',memoryKeywords:['Peterson算法','临界区','flag数组']}
 ];
 const groups=orderedSimilarQuestionGroups(bank);
 assert.deepEqual(groups.find(group=>group.length>1),[0,2]);
 assert.deepEqual(orderQuestionsBySimilarity(bank).map(q=>q.id),['peterson-a','peterson-b','banker']);
});

test('identical stems with different answers stay in one study group but retain independent source records',()=>{
 const first={id:'same-a',question:'Peterson 算法的核心作用是什么？',options:['实现互斥','避免死锁'],rawAnswer:[0],type:'single'};
 const second={id:'same-b',question:'Peterson 算法的核心作用是什么？',options:['实现互斥','避免死锁'],rawAnswer:[1],type:'single'};
 const other={id:'other',question:'函数 f(x)=x² 在 x=3 处的导数是多少？',options:['6','3'],rawAnswer:[0],type:'single'};
 const ordered=orderQuestionsBySimilarity([other,first,second]);
 assert.deepEqual(ordered.map(q=>q.id),['other','same-a','same-b']);
 assert.deepEqual(ordered[1].rawAnswer,[0]);
 assert.deepEqual(ordered[2].rawAnswer,[1]);
 assert.notEqual(ordered[1],ordered[2]);
});

test('multi-keyword OR search parses separators and respects searchScope',()=>{
 assert.deepEqual(parseSearchTerms(' 全会 | 会议，人大；党章、全会 '),['全会','会议','人大','党章']);
 assert.deepEqual(parseSearchTerms('   '),[]);
 const f=defaultSearchFilters();
 assert.deepEqual(searchQuestionBank(bank,'秦代|外交',f).map(q=>q.id),['2','4']);
 assert.deepEqual(searchQuestionBank(bank,'秦代，议会监督',f).map(q=>q.id),['2','4']);
 assert.deepEqual(searchQuestionBank(bank,'议会监督',{...f,searchScope:'all'}).map(q=>q.id),['4']);
 assert.deepEqual(searchQuestionBank(bank,'议会监督',{...f,searchScope:'stem_options'}).map(q=>q.id),[]);
 assert.deepEqual(searchQuestionBank(bank,'外交',{...f,searchScope:'stem_options'}).map(q=>q.id),['4']);
 assert.deepEqual(searchQuestionBank(bank,'外交',{...f,searchScope:'stem'}).map(q=>q.id),[]);
 assert.equal(matchesSearchKeyword(bank[0],'999','stem',999),true);
 assert.equal(matchesSearchKeyword(bank[0],'888','stem',999),false);
 assert.deepEqual(matchingOptions(bank[1],'秦代 商代'),['商代','秦代']);
});

test('regular quiz sessions keep selected similar questions adjacent without dropping or merging questions',()=>{
 const relatedA={id:'quiz-related-a',question:'Peterson 算法如何通过 flag 数组标记进入临界区？',options:['设置自己的标志','释放资源'],rawAnswer:[0],type:'single',category:'进程同步',memoryKeywords:['Peterson算法','临界区','flag数组']};
 const unrelated={id:'quiz-unrelated',question:'银行家算法如何判断系统是否处于安全状态？',options:['安全性算法','页面置换'],rawAnswer:[0],type:'single',category:'死锁',memoryKeywords:['银行家算法','安全性算法']};
 const relatedB={id:'quiz-related-b',question:'两个进程采用 Peterson 方案时，如何表示请求进入临界区？',options:['设置自己的标志','释放资源'],rawAnswer:[0],type:'single',category:'进程同步',memoryKeywords:['Peterson算法','临界区','flag数组']};
 const selected=[unrelated,relatedA,relatedB];
 const ordered=orderQuestionsBySimilarity(selected);
 const ids=ordered.map(q=>q.id);
 assert.equal(ids.length,selected.length);
 assert.deepEqual(new Set(ids),new Set(selected.map(q=>q.id)));
 assert.equal(Math.abs(ids.indexOf(relatedA.id)-ids.indexOf(relatedB.id)),1);
 assert.deepEqual(relatedA.rawAnswer,[0]);
 assert.deepEqual(relatedB.rawAnswer,[0]);
});

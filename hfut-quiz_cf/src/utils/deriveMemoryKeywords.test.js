import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseEnglishCultureJson,parseHgdmyMaogaiJson,parseMaogaiJson,parseExcelData,parseOldFormatData} from '../maogaiParser.js';
import {deriveMemoryKeywords,withMemoryKeywords} from './deriveMemoryKeywords.js';
import {splitMemoryKeywords} from './memoryKeywords.js';
const read=name=>JSON.parse(readFileSync(new URL('../../public/'+name,import.meta.url),'utf8'));
function verify(bank,count){
 const questions=Object.values(bank).flat();
 assert.equal(questions.length,count);
 assert.equal(new Set(questions.map(q=>q.id)).size,count);
 for(const q of questions){
  assert.ok(q.memoryKeywords?.length,q.id+' missing keywords');
  assert.equal(new Set(q.memoryKeywords).size,q.memoryKeywords.length);
  const fields=[q.question,q.explanation,...(q.type==='judgment'?[]:q.rawAnswer.map(i=>String(q.options[i]??'')))];
  for(const k of q.memoryKeywords)assert.ok(fields.some(f=>String(f).includes(k)),q.id+': '+k);
 }
}
test('all JSON banks have source-grounded keywords, with stable IDs and answers',()=>{
 const cases=[['maogai_full.json',parseMaogaiJson,1084],['hgdmy-maogai.json',parseHgdmyMaogaiJson,619],['english-culture.json',parseEnglishCultureJson,169]];
 for(const [name,parse,count] of cases){
  const source=read(name),list=source.questions||source;
  assert.ok(list.every(q=>q.memoryKeywords?.length));
  const bank=parse(source);verify(bank,count);
  const raw=list.map(({memoryKeywords:_mk,...q})=>q);
  const old=Array.isArray(source)?raw:{...source,questions:raw};
  const strip=b=>Object.fromEntries(Object.entries(b).map(([k,qs])=>[k,qs.map(({memoryKeywords:_mk,...q})=>q)]));
  assert.deepEqual(strip(bank),strip(parse(old)));
 }
});
test('Chinese and English terms preserve source, answer and meaningful qualifiers',()=>{
 const q={type:'single',question:'下列关于新民主主义革命理论的说法中错误的是（）。',options:['民族资产阶级','武装斗争'],rawAnswer:[0],explanation:''};
 const keys=deriveMemoryKeywords(q,'maogai');
 assert.ok(keys.includes('民族资产阶级'));
 assert.ok(keys.includes('新民主主义革命理论'));
 assert.ok(keys.includes('错误的是'));
 const e={type:'judgment',question:'Most people in Scotland speak Gaelic.',options:['正确','错误'],rawAnswer:[1],explanation:'记忆点：Gaelic is a minority language.'};
 const k=deriveMemoryKeywords(e,'english-culture');
 assert.ok(k.includes('Most')||k.includes('Scotland'));assert.ok(k.includes('Gaelic'));
 assert.ok(!k.includes('错误'));
 assert.deepEqual(splitMemoryKeywords('US BUSINESS 1921 19210',['US','1921']).filter(p=>p.highlight).map(p=>p.text),['US','1921']);
 assert.deepEqual(withMemoryKeywords(q,'maogai',['虚构词组']).memoryKeywords,keys);
});
test('both innovation workbook parsers attach keywords without changing answer or ID',()=>{
 const row=['单选','创业融资的主要方式是（）。','A','融资方式','','','股权融资','企业文化'];
 const modern=parseExcelData([['题型','题干'],row],1,'第一讲');
 assert.equal(modern[0].id,'L1-1');assert.deepEqual(modern[0].rawAnswer,[0]);assert.ok(modern[0].memoryKeywords.includes('股权融资'));verify({1:modern},1);
 const legacy=['目录/创业融资','单选','','','下列属于债权融资的是（）。','A','解析','','','','','银行贷款','股权融资'];
 const parsed=parseOldFormatData([['目录','题目类型'],legacy],99,'旧题库');
 assert.equal(parsed[0].id,'OLD-99-1');assert.deepEqual(parsed[0].rawAnswer,[0]);assert.ok(parsed[0].memoryKeywords.includes('银行贷款'));verify({99:parsed},1);
});


test('custom JSON imports use generic keywords and preserve curated source-grounded terms',async()=>{
 const {parseCustomJson}=await import('./customParser.js');
 const {enrichCustomBank}=await import('./deriveMemoryKeywords.js');
 const source=[
 {type:'single',question:'下列关于计算机网络中拥塞控制的说法，错误的是？',options:['慢启动','直接增加缓存'],answer:'A',explanation:'TCP 使用慢启动探测可用带宽。'},
 {type:'multiple',question:'Which transport protocols are connection oriented?',options:['TCP','SCTP','UDP'],answer:'AB',explanation:'TCP and SCTP are connection oriented.'},
 {type:'judgment',question:'HTTP 是应用层协议。',answer:true},
 {type:'fill',question:'网络层常用的路由选择协议是___。',answer:'OSPF',explanation:'开放最短路径优先。'},
 {type:'big',question:'简述虚拟内存。',answer:'按需分页；地址转换；缺页处理'},
 {type:'single',question:'Which language uses ownership?',options:['Rust','Python'],answer:'A',memoryKeywords:['ownership','Rust','虚构知识点']}
 ];
 const bank=parseCustomJson(source,'custom_demo');
 verify(bank,source.length);
 const qs=Object.values(bank).flat();
 assert.deepEqual(qs[0].rawAnswer,[0]);assert.ok(qs[0].memoryKeywords.includes('慢启动'));assert.ok(qs[0].memoryKeywords.includes('错误的是'));
 assert.ok(qs[1].memoryKeywords.includes('TCP'));assert.ok(qs[1].memoryKeywords.includes('SCTP'));
 assert.ok(qs[3].memoryKeywords.includes('OSPF'));assert.ok(qs[4].memoryKeywords.includes('地址转换'));
 assert.deepEqual(qs[5].memoryKeywords,['ownership','Rust']);
 assert.equal(enrichCustomBank(bank),bank);
});

test('existing custom bank receives metadata only and repeated migration is idempotent',async()=>{
 const {enrichCustomBank}=await import('./deriveMemoryKeywords.js');
 const raw={1:[{id:'custom_old-Q1',type:'single',question:'TCP 建立连接需要几次握手？',options:['三次握手','两次握手'],rawAnswer:[0],explanation:'三次握手建立连接。',category:'网络',lectureId:1}]};
 const updated=enrichCustomBank(raw);
 assert.notEqual(updated,raw);assert.equal(raw[1][0].memoryKeywords,undefined);
 const {memoryKeywords,...rest}=updated[1][0];assert.deepEqual(rest,raw[1][0]);assert.ok(memoryKeywords.includes('三次握手'));
 assert.equal(enrichCustomBank(updated),updated);
});


test('Smart Academy banks preserve source IDs, chapters, question types and answers',async()=>{
 const {SMART_ACADEMY_BANKS,parseSmartAcademyBank}=await import('./smartAcademyBanks.js');
 const {getQuestionSubjectId}=await import('./questionId.js');
 const {parseFillAnswer}=await import('./fillAnswer.js');
 const ids=new Set();let count=0;
 for(const course of SMART_ACADEMY_BANKS){
   const raw=read(course.id+'.json');
   const bank=parseSmartAcademyBank(raw,{...course,smartAcademySlug:course.slug});
   const qs=Object.values(bank).flat();
   assert.equal(qs.length,course.questionCount);count+=qs.length;
   for(const q of qs){
     assert.equal(getQuestionSubjectId(q.id),course.id);assert.ok(!ids.has(q.id));ids.add(q.id);
     const source=raw.find(r=>r.id===q.sourceId);assert.ok(source&&!source.badAnswer);
     assert.equal(q.question,source.question);assert.equal(q.category,source.chapter);assert.equal(q.source,'智慧马院');assert.equal(q.sourceAuthor,'SaltGardenia');
     assert.ok(q.rawAnswer.every(i=>i>=0&&i<q.options.length));
     if(q.type==='fill'){assert.deepEqual(q.rawAnswer,[0]);assert.ok(parseFillAnswer(q.options[0],q.question).length);}
     else if(q.type==='judgment')assert.deepEqual(q.rawAnswer,Array.isArray(source.answer)?source.answer:[source.answer]);
     else {assert.deepEqual(q.rawAnswer,source.answer);assert.deepEqual(q.options,source.options);}
     assert.ok(Array.isArray(q.memoryKeywords));
   }
 }
 assert.equal(count,SMART_ACADEMY_BANKS.reduce((total,course)=>total+course.questionCount,0));
});


test('academy Maogai latest 619-question set preserves mapped IDs and marks additions',()=>{
 const source=read('hgdmy-maogai.json');
 const qs=parseHgdmyMaogaiJson(source)['1'];
 assert.equal(qs.length,619);
 assert.equal(new Set(qs.map(q=>q.id)).size,619);
 assert.equal(qs[0].id,'HGD-MG-1');
 assert.notEqual(qs[0].isNew,true);
 const added=qs.filter(q=>q.isNew===true);
 assert.equal(added.length,449);
 assert.ok(added.every(q=>Number(q.id.slice('HGD-MG-'.length))>=582));
 for(const [id,index] of [['HGD-MG-25',25],['HGD-MG-61',49],['HGD-MG-81',71],['HGD-MG-87',64],['HGD-MG-261',259]]){ const q=qs.find(x=>x.id===id); assert.ok(q); assert.notEqual(q.isNew,true); assert.equal(q.question,source.questions[index].stem); }
 const fill=qs.find(q=>q.id==='HGD-MG-98');
 assert.equal(fill.type,'fill');
 assert.deepEqual(fill.options,['辩证唯物主义;唯物辩证法']);
 assert.deepEqual(fill.rawAnswer,[0]);
 assert.equal(qs.filter(q=>q.type==='judgment').length,139);
 assert.ok(qs.every(q=>q.memoryKeywords?.length));
});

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
 const cases=[['maogai_full.json',parseMaogaiJson,1084],['hgdmy-maogai.json',parseHgdmyMaogaiJson,581],['english-culture.json',parseEnglishCultureJson,169]];
 for(const [name,parse,count] of cases){
  const source=read(name),list=source.questions||source;
  assert.ok(list.every(q=>q.memoryKeywords?.length));
  const bank=parse(source);verify(bank,count);
  const raw=list.map(({memoryKeywords,...q})=>q);
  const old=Array.isArray(source)?raw:{...source,questions:raw};
  const strip=b=>Object.fromEntries(Object.entries(b).map(([k,qs])=>[k,qs.map(({memoryKeywords,...q})=>q)]));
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

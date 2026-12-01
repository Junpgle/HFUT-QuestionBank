import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseMicrofilmBank,MICROFILM_SUBJECT_ID} from './microfilmBank.js';
import {getQuestionSubjectId} from './questionId.js';
import {SUBJECTS} from '../config/quizConfig.js';
import {parseCommunityBank} from './communityBanks.js';
import {communityQuestionBelongs} from './communityBankContract.js';
import {correctionIds} from '../../../hfut-backend/src/question-corrections.js';
import {locate,bankPath} from '../../../scripts/correction-bank.mjs';
const source=JSON.parse(readFileSync(new URL('../../public/community-4e8b6d2c1f7a49b3a5d0e6c8f2a1b7d9.json',import.meta.url),'utf8'));
const legacySource=JSON.parse(readFileSync(new URL('../../public/microfilm.json',import.meta.url),'utf8'));
test('微电影题库保留全部五种题型、原答案、稳定 ID 与勘误映射',()=>{
 const directBank=parseMicrofilmBank(source);
 const subject=SUBJECTS.find(s=>s.id===MICROFILM_SUBJECT_ID);
 const bank=parseCommunityBank(source,subject),rows=bank[1];
 assert.equal(subject.communityBank,true);assert.equal(subject.microfilmBank,true);
 assert.ok(subject.tags.includes('社区贡献'));assert.equal(subject.contributor,'条小条');
 assert.equal(communityQuestionBelongs(subject.id,'MICROFILM-1'),true);
 assert.deepEqual(bank,directBank);
 assert.equal(rows.length,364);assert.deepEqual(source,legacySource);
 assert.deepEqual(rows.reduce((a,q)=>(a[q.type]=(a[q.type]||0)+1,a),{}),{single:167,multiple:52,fill:10,judgment:129,big:6});
 assert.equal(new Set(rows.map(q=>q.id)).size,364);
 assert.equal(subject.questionCount,364);assert.deepEqual(subject.getChapters(bank),[{id:1,name:'全部题目'}]);
 assert.equal(subject.communityRegistryId,'community-4e8b6d2c1f7a49b3a5d0e6c8f2a1b7d9');
 assert.equal(bankPath(subject.id),'hfut-quiz_cf/public/community-4e8b6d2c1f7a49b3a5d0e6c8f2a1b7d9.json');
 for(const [i,q] of rows.entries()){
   const s=source[i];assert.equal(q.id,s.id);assert.equal(q.question,s.question);
   assert.equal(getQuestionSubjectId(q.id),subject.id);assert.ok(correctionIds[subject.id].test(q.id));
   assert.equal(locate(source,subject.id,q.id).q,s);
   assert.equal(q.explanation,s.explanation||'暂无解析');assert.ok(q.memoryKeywords.length);
   if(q.type==='judgment')assert.deepEqual(q.rawAnswer,[s.answer?0:1]);
   else if(['fill','big'].includes(q.type)){assert.deepEqual(q.options,[s.answer]);assert.deepEqual(q.rawAnswer,[0]);}
   else {assert.deepEqual(q.options,s.options);assert.deepEqual(q.rawAnswer,s.answer);}
 }
 assert.throws(()=>parseMicrofilmBank([source[0],source[0]]),/重复/);
 assert.throws(()=>parseMicrofilmBank([{...source[0],answer:[999]}]),/下标/);
});

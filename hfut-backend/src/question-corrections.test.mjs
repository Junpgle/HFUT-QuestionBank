import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCorrection} from './question-corrections.js';
const base={subject:'innovation',questionId:'L1-2',stem:'题干',original:'旧解析',proposed:'新解析',reason:'教材第一章',contributor:'同学A',publishConsent:true};
test('requires specific authorization and validates public alias',()=>{
 assert.equal(validateCorrection(base).contributor,'同学A');
 assert.equal(validateCorrection({...base,contributor:''}).contributor,'匿名用户');
 for(const patch of [{publishConsent:false},{questionId:'../../x'},{subject:'custom_1'},{subject:'cql-xingce-2026-spring',questionId:'CQL-XINGCE-2026-SPRING-1'},{contributor:'x@example.com'},{proposed:'https://bad.example/'},{reason:'<img>'},{proposed:'旧解析'}])assert.equal(validateCorrection({...base,...patch}),null);
});

import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
test('migration rejects inactive owners, prevents duplicate open corrections and deletes account records',()=>{
 const db=new DatabaseSync(':memory:');
 db.exec("PRAGMA foreign_keys=ON; CREATE TABLE Users(id INTEGER PRIMARY KEY,email_verified INTEGER); INSERT INTO Users VALUES(1,1),(2,0); CREATE TABLE AccountPrivacyWithdrawals(user_id INTEGER,resumed_at TEXT);");
 db.exec(readFileSync(new URL('../migrations/0007_question_corrections.sql',import.meta.url),'utf8'));
 const add=(id,uid)=>db.prepare("INSERT INTO QuestionCorrections(id,user_id,subject,question_id,stem,original,proposed,reason,contributor) VALUES(?,?,'innovation','L1-2','题干','原解析','新解析','理由','匿名用户')").run(id,uid);
 assert.throws(()=>add('x',2),/account not active/);
 add('a',1);assert.throws(()=>add('b',1),/UNIQUE/);
 db.exec("UPDATE QuestionCorrections SET status='cancelled' WHERE id='a'");add('b',1);
 db.exec("INSERT INTO AccountPrivacyWithdrawals VALUES(1,NULL)");
 assert.throws(()=>add('c',1),/account not active/);
 db.exec('DELETE FROM Users WHERE id=1');
 assert.equal(db.prepare('SELECT COUNT(*) n FROM QuestionCorrections').get().n,0);db.close();
});

import {decodeCorrection} from '../../hfut-quiz_cf/src/utils/correctionContract.js';
test('typed answer corrections require valid changed indices and reject payload injection',()=>{
 const baseline={type:'single',options:['甲','乙','丙','丁'],answer:[0]};
 const correction={kind:'answer',baseline,changes:{answer:[3]}};
 const v=validateCorrection({...base,proposed:undefined,correction});
 assert.deepEqual(decodeCorrection(v.proposed),correction);
 for(const changes of [{answer:[0]},{answer:[4]},{answer:[1,2]},{answer:[1],explanation:'注入'}])assert.equal(validateCorrection({...base,correction:{...correction,changes}}),null);
 assert.equal(validateCorrection({...base,correction:{kind:'question',baseline,changes:{options:['乙','甲','丙','丁']}}}),null);
 assert.equal(validateCorrection({...base,correction:{kind:'question',baseline,changes:{stem:'<img>'}}}),null);
 assert.equal(validateCorrection({...base,proposed:'<qbank-correction-v2>{}'}),null);
});

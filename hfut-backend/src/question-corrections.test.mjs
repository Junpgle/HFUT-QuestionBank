import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCorrection} from './question-corrections.js';
const base={subject:'innovation',questionId:'L1-2',stem:'题干',original:'旧解析',proposed:'新解析',reason:'教材第一章',contributor:'同学A',publishConsent:true};
test('requires specific authorization and validates public alias',()=>{
 assert.equal(validateCorrection(base).contributor,'同学A');
 assert.equal(validateCorrection({...base,contributor:''}).contributor,'匿名用户');
 for(const patch of [{publishConsent:false},{questionId:'../../x'},{subject:'custom_1'},{contributor:'x@example.com'},{proposed:'https://bad.example/'},{reason:'<img>'},{proposed:'旧解析'}])assert.equal(validateCorrection({...base,...patch}),null);
});

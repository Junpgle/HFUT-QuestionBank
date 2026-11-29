import test from 'node:test';
import assert from 'node:assert/strict';
import {publicInteractionRetired} from './public-interaction.js';
test('all old public contribution paths are retired',()=>{
 for(const path of ['/api/comments','/api/comments/1','/api/comments/1/like','/api/explanations','/api/explanations/1','/api/explanations/1/vote','/api/thread/L1-4','/api/batch-threads','/api/%63omments'])assert.equal(publicInteractionRetired(path),true,path);
 for(const path of ['/api/user/comments','/api/user/explanations','/api/user/report-bundle','/api/userProgress','/api/sync-all','/api/learning/exchange','/api/getWrongQuestionRanking'])assert.equal(publicInteractionRetired(path),false,path);
});

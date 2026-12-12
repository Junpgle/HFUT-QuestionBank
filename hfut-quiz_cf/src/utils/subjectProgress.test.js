import test from 'node:test';
import assert from 'node:assert/strict';
import {indexSubjectProgress} from './subjectProgress.js';

const index=(changes,excluded=[])=>indexSubjectProgress({
    history:[],brushedIds:[],masteredIds:[],memorizedIds:[],favoriteIds:[],wrongIds:[],...changes,
},new Set(excluded));

test('首页按题库保留首条历史，补充题归入原课程，不计已撤下和不可掌握的题',()=>{
    const extra='SUP-maogai-'+'a'.repeat(32)+'-Q1';
    const stats=index({
        history:[null,{questionId:extra,timestamp:'2026-12-12'},{questionId:'MG-1',timestamp:'2026-12-10'}],
        brushedIds:new Set(['MG-1',extra,'CQL-HANZI-67']),
        masteredIds:new Set(['MG-1',extra,'CQL-HANZI-67']),
    },['MG-1']);
    assert.deepEqual(stats.get('maogai'),{lastBrushedTime:'2026-12-12',brushedCount:2,masteredCount:1,hasLearningRecord:true});
    assert.equal(stats.has('cql-hanzi'),false);
});

test('仅有背题、收藏、错题或历史的题库仍可在首页显示',()=>{
    const community='b'.repeat(32);
    const stats=index({
        history:[{questionId:'L1-1',timestamp:'2026-12-10'}],
        memorizedIds:['custom_bank-Q2'],favoriteIds:['PRV-abc-Q1'],wrongIds:['COMM-'+community+'-Q1'],
    });
    for(const key of ['innovation','custom_bank','private-abc','community-'+community]){
        assert.equal(stats.get(key).hasLearningRecord,true);
        assert.equal(stats.get(key).brushedCount,0);
        assert.equal(stats.get(key).masteredCount,0);
    }
    assert.equal(index({}).size,0);
});

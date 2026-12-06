import test from 'node:test';
import assert from 'node:assert/strict';
import {readDraft,writeDraft,readExclusions,writeExclusions,clearPrivateSubjectSession} from './session.js';

function withStorage(run){
  const previous=globalThis.localStorage;
  const values=new Map();
  globalThis.localStorage={
    getItem:key=>values.has(key)?values.get(key):null,
    setItem:(key,value)=>values.set(key,String(value)),
    removeItem:key=>values.delete(key),
    _values:values
  };
  try{return run(globalThis.localStorage);}finally{
    if(previous===undefined)delete globalThis.localStorage;
    else globalThis.localStorage=previous;
  }
}

test('private-bank answer drafts are never persisted while exclusion IDs remain resumable',()=>{
  withStorage(storage=>{
    const user={id:7},subject='private-alpha';
    assert.equal(writeDraft(user,subject,{task:{id:'PRV-alpha-Q1'},answer:{text:'private answer'}}),true);
    assert.equal(readDraft(user,subject),null);
    assert.equal(writeExclusions(user,subject,{ids:['PRV-alpha-Q1']}),true);
    assert.deepEqual(readExclusions(user,subject),{types:[],ids:['PRV-alpha-Q1']});
    assert.equal(storage._values.size,1);
  });
});

test('deleting a private subject clears any legacy draft, exclusions and timing samples',()=>{
  withStorage(storage=>{
    const user={id:7},subject='private-alpha';
    storage.setItem('qbank:learning-draft:v1:7:'+subject,'{}');
    storage.setItem('qbank:learning-exclusions:v1:7:'+subject,'{}');
    storage.setItem('qbank:learning-pace:v1:7:'+subject,'{}');
    clearPrivateSubjectSession(user,subject);
    assert.equal(storage._values.size,0);
  });
});

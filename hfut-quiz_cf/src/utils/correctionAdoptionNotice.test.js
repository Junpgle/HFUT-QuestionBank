import test from 'node:test';
import assert from 'node:assert/strict';
import {readSeenCorrections,unseenAdoptedIds,acknowledgeCorrections,correctionNoticeKey,shouldFocusCorrections,correctionsLink} from './correctionAdoptionNotice.js';
const ids=['12345678-1234-1234-1234-123456789abc','22345678-1234-1234-1234-123456789abc','32345678-1234-1234-1234-123456789abc'];
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
test('only accepted corrections generate notices, no duplicates and no other account receipts',()=>{
 const s=storage(),rows=[{id:ids[0],status:'merged'},{id:ids[0],status:'merged'},{id:ids[1],status:'review'},{id:ids[2],status:'closed'},{id:'bad',status:'merged'}];
 assert.deepEqual(unseenAdoptedIds(rows,readSeenCorrections('one',s)),[ids[0]]);
 acknowledgeCorrections('one',[ids[0]],s);
 assert.deepEqual(unseenAdoptedIds(rows,readSeenCorrections('one',s)),[]);
 assert.deepEqual(unseenAdoptedIds(rows,readSeenCorrections('two',s)),[ids[0]]);
 rows[2].status='merged';
 assert.deepEqual(unseenAdoptedIds(rows,readSeenCorrections('one',s)),[ids[1]]);
});
test('storage failures are safe and invalid stored data is ignored',()=>{
 const s=storage();s.setItem(correctionNoticeKey('broken'),'{');
 assert.equal(readSeenCorrections('broken',s).size,0);
 acknowledgeCorrections('offline',[ids[1]],null);
 assert.equal(readSeenCorrections('offline',null).has(ids[1]),true);
});
test('deep link targets correction history without changing privacy redirect',()=>{
 assert.equal(shouldFocusCorrections(correctionsLink),true);
 assert.equal(shouldFocusCorrections('#/account?reason=privacy&return=%2F'),false);
});

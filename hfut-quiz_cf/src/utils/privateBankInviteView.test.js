import test from 'node:test';
import assert from 'node:assert/strict';
import {inviteTimestamp,formatInviteTimestamp,classifyInvite,groupInvites} from './privateBankInviteView.js';

test('SQLite UTC timestamps and ISO dates refer to the same instant',()=>{
  assert.equal(inviteTimestamp('2026-12-06 15:59:13').toISOString(),'2026-12-06T15:59:13.000Z');
  assert.equal(inviteTimestamp('2026-12-07T00:59:13+09:00').getTime(),inviteTimestamp('2026-12-06 15:59:13').getTime());
  assert.equal(inviteTimestamp('invalid'),null);
  assert.equal(formatInviteTimestamp(null),'—');
  assert.match(formatInviteTimestamp('2026-12-06 15:59:13'),/2026/);
});
test('invite status respects revocation, expiration and redemption limit',()=>{
  const now=Date.parse('2026-12-06T16:00:00Z');
  assert.equal(classifyInvite({maxUses:null,usedCount:120},now),'active');
  assert.equal(classifyInvite({maxUses:1,usedCount:1},now),'used');
  assert.equal(classifyInvite({expiresAt:'2026-12-06T16:00:00Z'},now),'expired');
  assert.equal(classifyInvite({revokedAt:'2026-12-06 15:59:13',maxUses:1,usedCount:1},now),'revoked');
});
test('only usable invitations remain in the main list, newest first',()=>{
  const rows=[
    {id:'old',createdAt:'2026-12-05 12:00:00',maxUses:1,usedCount:0},
    {id:'new',createdAt:'2026-12-06T15:00:00Z',maxUses:null,usedCount:3},
    {id:'used',createdAt:'2026-12-06 15:15:00',maxUses:1,usedCount:1},
    {id:'revoked',createdAt:'2026-12-06 15:30:00',revokedAt:'2026-12-06 15:45:00'},
    {id:'expired',createdAt:'2026-12-06 14:00:00',expiresAt:'2026-12-06 15:00:00'}
  ];
  const grouped=groupInvites(rows,Date.parse('2026-12-06T16:00:00Z'));
  assert.deepEqual(grouped.active.map(i=>i.id),['new','old']);
  assert.deepEqual(grouped.history.map(i=>i.id),['revoked','used','expired']);
  assert.equal(rows[0].status,undefined);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {getSubjectChapterOptions} from './subjectAdapter.js';

const subject={id:'private-bank-a',bankId:'bank-a',privateBank:true,lectures:[]};
const chapters=[{id:3,name:'导论',count:25},{id:8,name:'第一章',count:90}];
const summary={bankId:'bank-a',chapters};

test('offline private bank with no public lectures uses authorized chapter summary',()=>{
  assert.deepEqual(getSubjectChapterOptions(subject,summary),chapters);
});

test('worker chapter IDs, names and counts override stale metadata',()=>{
  assert.deepEqual(getSubjectChapterOptions({...subject,lectures:[{id:1,name:'旧章节'}]},summary),chapters);
});

test('unrelated private bank summaries never leak across subjects',()=>{
  assert.deepEqual(getSubjectChapterOptions(subject,{...summary,bankId:'bank-b'}),[]);
  assert.deepEqual(getSubjectChapterOptions(subject),[]);
});

test('public, custom and trial chapter metadata remains supported',()=>{
  const lectures=[{id:1,name:'第一章'}];
  assert.deepEqual(getSubjectChapterOptions({lectures},summary),lectures);
  assert.deepEqual(getSubjectChapterOptions({chapters:lectures}),lectures);
  assert.deepEqual(getSubjectChapterOptions({...subject,lectures}),lectures);
});

test('all App chapter consumers use the same authorized options',async()=>{
  const app=await readFile(new URL('../App.jsx',import.meta.url),'utf8');
  assert.match(app,/getSubjectChapterOptions\(currentSubject,activePrivateBankSummary\)/);
  assert.doesNotMatch(app,/getSubjectChapterOptions\(currentSubject\)/);
  assert.equal((app.match(/currentChapterOptions\.map\(/g)||[]).length,2);
  assert.equal((app.match(/chapterOptions=\{currentChapterOptions\}/g)||[]).length,5);
  assert.match(app,/l\.count \?\? allQuestionBank\[l\.id\]\?\.length/);
});

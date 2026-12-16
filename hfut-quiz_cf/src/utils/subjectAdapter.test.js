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

test('chapter options follow textbook order regardless of metadata order',()=>{
  const shuffled=[
    {id:17,name:'第十七章',count:111},
    {id:9,name:'第九章',count:81},
    {id:3,name:'第三章',count:72},
    {id:18,name:'结语',count:5},
    {id:0,name:'导论',count:73},
    {id:2,name:'第二章',count:104},
    {id:1,name:'第一章',count:99},
  ];
  const sorted=getSubjectChapterOptions(subject,{bankId:'bank-a',chapters:shuffled});
  assert.deepEqual(sorted.map(ch=>ch.id),[0,1,2,3,9,17,18]);
  assert.equal(sorted[5].count,111);
});

test('public and custom chapter arrays are sorted without changing chapter IDs',()=>{
  const lectures=[{id:5,name:'第五章'},{id:1,name:'导论'},{id:2,name:'第一章'}];
  assert.deepEqual(getSubjectChapterOptions({lectures}).map(ch=>ch.id),[1,2,5]);
});

test('all App chapter consumers use the same authorized options',async()=>{
  const app=await readFile(new URL('../App.jsx',import.meta.url),'utf8');
  assert.match(app,/getSubjectChapterOptions\(currentSubject,activePrivateBankSummary\)/);
  assert.doesNotMatch(app,/getSubjectChapterOptions\(currentSubject\)/);
  assert.equal((app.match(/currentChapterOptions\.map\(/g)||[]).length,2);
  assert.equal((app.match(/chapterOptions=\{currentChapterOptions\}/g)||[]).length,5);
  assert.match(app,/l\.count \?\? allQuestionBank\[l\.id\]\?\.length/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {collectReleaseContributors,appendCommunityContributors,collectReleaseSourceAuthors,appendSourceAuthors} from './release-contributors.mjs';

test('只收录本次版本新增题库的公开署名',()=>{
 const names=collectReleaseContributors({
  previousBanks:[{id:'old',questionCount:10,contributor:'旧贡献者'}],
  currentBanks:[
   {id:'old',questionCount:12,contributor:'旧贡献者'},
   {id:'new',questionCount:20,contributor:'Junpgle'}
  ]
 });
 assert.deepEqual(names,['Junpgle']);
});

test('只统计本次新增的有效增量，并排除匿名和零新增记录',()=>{
 const names=collectReleaseContributors({
  previousBanks:[{id:'bank',questionCount:10,contributions:[{issue:1,contributor:'已有贡献者',added:2}]}],
  currentBanks:[{id:'bank',questionCount:15,contributions:[
   {issue:1,contributor:'已有贡献者',added:2},
   {issue:2,contributor:'新增贡献者',added:3},
   {issue:3,contributor:'匿名用户',added:1},
   {issue:4,contributor:'未新增题目',added:0}
  ]}]
 });
 assert.deepEqual(names,['新增贡献者']);
});

test('统计社区增量题库，并对同一署名去重',()=>{
 const names=collectReleaseContributors({
  previousSupplements:[{subject:'innovation',contributions:[{id:'old',contributor:'Junpgle',count:2}]}],
  currentSupplements:[
   {subject:'innovation',contributions:[
    {id:'old',contributor:'Junpgle',count:2},
    {id:'new',contributor:'Junpgle',count:4}
   ]},
   {subject:'maogai',contributions:[{id:'other',contributor:'另一位贡献者',count:5}]}
  ]
 });
 assert.deepEqual(names,['Junpgle','另一位贡献者']);
});

test('新题库及同一版本内的追加贡献都会被统计',()=>{
 const names=collectReleaseContributors({
  currentBanks:[{id:'new',name:'新题库',questionCount:5,contributor:'Junpgle',contributions:[
   {issue:20,contributor:'追加者',added:2}
  ]}]
 });
 assert.deepEqual(names,['Junpgle','追加者']);
});

test('匿名投稿不公开显示，且更新发布说明可重复执行',()=>{
 const body='## 5.19.0\n\n### Features\n\n- 新增功能';
 const once=appendCommunityContributors(body,['匿名用户','Junpgle','Junpgle']);
 assert.match(once,/### 社区贡献者/);
 assert.match(once,/- Junpgle/);
 assert.doesNotMatch(once,/匿名用户/);
 assert.equal(appendCommunityContributors(once,['Junpgle']),once);
 assert.equal(appendCommunityContributors(body,['匿名用户'] ),body);
});


test('upstream authors are credited when their source banks first enter the release',()=>{
 const names=collectReleaseSourceAuthors({
  currentCourseBanks:[
   {id:'cql-hanzi',questionCount:254,sourceAuthor:'gforoosge'},
   {id:'cql-career',questionCount:824,sourceAuthor:'Excel 导入'}
  ],
  currentSmartAcademyBanks:[
   {id:'hgdmy-sizheng',questionCount:630,sourceAuthor:'SaltGardenia'},
   {id:'hgdmy-mayuan',questionCount:621,sourceAuthor:'SaltGardenia'}
  ]
 });
 assert.deepEqual(names,['gforoosge','SaltGardenia']);
});

test('unchanged upstream banks are not re-credited for later Qbank-only maintenance',()=>{
 const banks=[{id:'cql-hanzi',questionCount:254,sourceAuthor:'gforoosge'}];
 const names=collectReleaseSourceAuthors({previousCourseBanks:banks,currentCourseBanks:banks});
 assert.deepEqual(names,[]);
});

test('source-author release section is idempotent and remains separate from community contributors',()=>{
 const body='## release\n\n### Features\n\n- Added bank';
 const once=appendSourceAuthors(body,['gforoosge','SaltGardenia']);
 const twice=appendSourceAuthors(once,['SaltGardenia','gforoosge']);
 assert.equal((twice.match(/### 题库来源作者/g)||[]).length,1);
 assert.match(twice,/- gforoosge/);
 assert.match(twice,/- SaltGardenia/);
});

test('new teacher revision credits both providers, ordinary maintenance does not',()=>{const old={id:'cql-hanzi',questionCount:262,sourceAuthor:'gforoosge'};const current={id:'cql-hanzi',questionCount:228,sourceAuthors:['加勒比水稻','gforoosge'],revisionSource:'2026-12-04 16:36'};assert.deepEqual(collectReleaseSourceAuthors({previousCourseBanks:[old],currentCourseBanks:[current]}),['加勒比水稻','gforoosge']);assert.deepEqual(collectReleaseSourceAuthors({previousCourseBanks:[current],currentCourseBanks:[current]}),[]);});

test('appendSourceAuthors strips stale section when sourceAuthors is empty',()=>{
 const existing='## release\n\n### 题库来源作者\n\n- OldAuthor\n\n### Features\n\n- Fix';
 const cleaned=appendSourceAuthors(existing,[]);
 assert.equal(cleaned.includes('### 题库来源作者'),false);
 assert.equal(cleaned.includes('OldAuthor'),false);
 assert.match(cleaned,/### Features/);
});

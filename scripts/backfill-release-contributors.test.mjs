import test from 'node:test';
import assert from 'node:assert/strict';
import {backfillReleaseContributors,appendChangelogContributors,parseSourceModule} from './backfill-release-contributors.mjs';

const bank=(id,name,contributor)=>({id,name,questionCount:10,contributor});
const releases=[
 {tag_name:'v5.18.0',published_at:'2026-12-03T00:00:00Z',body:'## 5.18.0'},
 {tag_name:'v5.17.0',published_at:'2026-12-02T00:00:00Z',body:'## 5.17.0'},
 {tag_name:'v5.11.0',published_at:'2026-11-30T00:00:00Z',body:'## 5.11.0'},
 {tag_name:'v5.10.0',published_at:'2026-11-29T00:00:00Z',body:'## 5.10.0'}
];
const snapshots={
 'v5.10.0':[],
 'v5.11.0':[bank('a','思想道德与法治','Junpgle')],
 'v5.16.0':[bank('a','思想道德与法治','Junpgle')],
 'v5.17.0':[bank('a','思想道德与法治','Junpgle'),bank('b','形势与政策5','Junpgle'),bank('c','抽象艺术学','newma')],
 'v5.18.0':[bank('a','思想道德与法治','Junpgle'),bank('b','形势与政策5','Junpgle'),bank('c','抽象艺术学','newma'),bank('d','数字影视编导与制作','suiwint'),bank('e','漫画艺术欣赏与创作','轻羽')]
};

test('按每个正式版本的差异回填对应贡献者，而非把历史名单放到最新版本',()=>{
 const readSnapshot=(tag,path)=>path.endsWith('community-banks.json')?(snapshots[tag]||[]):[];
 const changelog=[
  '## [5.18.0](link)','',
  '### Features','','- 新功能','',
  '## [5.17.0](link)','',
  '### Features','','- 新功能','',
  '## [5.11.0](link)','',
  '### Features','','- 新功能','',
  '## [5.10.0](link)',''
 ].join('\n');
 const result=backfillReleaseContributors({releases,readSnapshot,changelog});
 assert.deepEqual(result.updates.map(x=>[x.tag,x.contributors]),[
  ['v5.11.0',['Junpgle']],
  ['v5.17.0',['Junpgle','newma']],
  ['v5.18.0',['suiwint','轻羽']]
 ]);
 assert.match(result.changelog,/## \[5\.18\.0\][\s\S]*### 社区贡献者[\s\S]*- sui wint|## \[5\.18\.0\][\s\S]*- suiwint/);
 assert.match(result.changelog,/## \[5\.17\.0\][\s\S]*- Junpgle[\s\S]*- newma/);
 assert.match(result.changelog,/## \[5\.11\.0\][\s\S]*- Junpgle/);
 assert.match(result.changelog,/- 轻羽\n\n## \[5\.17\.0\]/);
 assert.doesNotMatch(result.updates[0].body,/newma|suiwint|轻羽/);
});

test('历史 Release 已有贡献者板块时替换而不重复追加',()=>{
 const body='## [5.11.0](link)\n\n### Features\n\n- 新题库\n\n### 社区贡献者\n\n- 旧名单';
 const once=appendChangelogContributors(body,'v5.11.0',['Junpgle']);
 assert.equal((once.match(/### 社区贡献者/g)||[]).length,1);
 assert.match(once,/- Junpgle/);
 assert.doesNotMatch(once,/- 旧名单/);
});

test('匿名署名和无注册表记录的版本不生成虚构名单',()=>{
 const readSnapshot=(tag,path)=>path.endsWith('community-banks.json')?
  (tag==='v5.11.0'?[bank('a','匿名题库','匿名用户')]:[]):[];
 const result=backfillReleaseContributors({releases:[
  {tag_name:'v5.10.0',published_at:'2026-11-29T00:00:00Z',body:'old'},
  {tag_name:'v5.11.0',published_at:'2026-11-30T00:00:00Z',body:'new'}
 ],readSnapshot,changelog:'## [5.11.0](link)\n'});
 assert.deepEqual(result.updates,[]);
});

test('CHANGELOG 中不存在的版本不会被误写到其他版本',()=>{
 assert.equal(appendChangelogContributors('## [5.18.0](link)','v5.11.0',['Junpgle']),'## [5.18.0](link)');
});


test('historical releases receive the upstream authors for the banks first included in each version',()=>{
 const smart=[{id:'hgdmy-sizheng',questionCount:630,sourceAuthor:'SaltGardenia'}];
 const course=[{id:'cql-hanzi',questionCount:254,sourceAuthor:'gforoosge'}];
 const readSnapshot=(tag,path)=>{
  if(path.endsWith('community-banks.json'))return snapshots[tag]||[];
  if(path.endsWith('smartAcademyBanks.js'))return tag==='v5.10.0'?[]:smart;
  if(path.endsWith('courseQuizBanks.js'))return tag==='v5.18.0'?course:[];
  return [];
 };
 const result=backfillReleaseContributors({
  releases:[
   {tag_name:'v5.18.0',published_at:'2026-12-03T00:00:00Z',body:'## v5.18.0'},
   {tag_name:'v5.11.0',published_at:'2026-11-30T00:00:00Z',body:'## v5.11.0'},
   {tag_name:'v5.10.0',published_at:'2026-11-29T00:00:00Z',body:'## v5.10.0'}
  ],
  readSnapshot,
  changelog:[
   '## [5.18.0](link)','',
   '## [5.11.0](link)','',
   '## [5.10.0](link)',''
  ].join('\n')
 });
 assert.deepEqual(result.updates.map(x=>[x.tag,x.sourceAuthors]),[
  ['v5.11.0',['SaltGardenia']],
  ['v5.18.0',['gforoosge']]
 ]);
 assert.match(result.changelog,/## \[5\.11\.0\][\s\S]*### 题库来源作者[\s\S]*- SaltGardenia/);
 assert.match(result.changelog,/## \[5\.18\.0\][\s\S]*- gforoosge/);
});


test('parses the Smart Academy source registry and its module-level SaltGardenia credit',()=>{
 const source=[
  '// Source: SaltGardenia/HFUT-CS-Online, commit 4928fa6, CC BY-NC-SA 4.0.',
  'export const SMART_ACADEMY_BANKS=[',
  '  {"id":"hgdmy-sizheng","questionCount":630}',
  '];',
  'export function parse(){}'
 ].join('\n');
 assert.deepEqual(parseSourceModule(source,'SMART_ACADEMY_BANKS'),[
  {id:'hgdmy-sizheng',questionCount:630,sourceAuthor:'SaltGardenia'}
 ]);
});

test('parses the mapped course-bank registry without assigning generic import labels as authors',()=>{
 const source=[
  'export const COURSE_QUIZ_BANKS=[',
  '  {"id":"cql-hanzi","questionCount":254,"sourceAuthor":"gforoosge"},',
  '  {"id":"cql-career","questionCount":824,"sourceAuthor":"Excel 导入"}',
  '].map(course=>({...course}));'
 ].join('\n');
 assert.deepEqual(parseSourceModule(source,'COURSE_QUIZ_BANKS'),[
  {id:'cql-hanzi',questionCount:254,sourceAuthor:'gforoosge'},
  {id:'cql-career',questionCount:824,sourceAuthor:'Excel 导入'}
 ]);
});


test('places the final release source-author section before the next top-level changelog heading',()=>{
 const changelog=[
  '## [5.6.0](link)','',
  '- Earlier release','',
  '## [5.5.1](link)','',
  '### Bug Fixes','','- Existing fix','',
  '## Changelog','','从 v5.5.0 起，后续前端版本由 Release Please 管理。',''
 ].join('\n');
 const result=backfillReleaseContributors({
  releases:[{tag_name:'v5.5.1',published_at:'2026-11-29T00:00:00Z',body:'old'}],
  readSnapshot:(tag,path)=>!tag?[]:path.endsWith('smartAcademyBanks.js')?[{id:'hgdmy-sizheng',questionCount:630,sourceAuthor:'SaltGardenia'}]:[],
  changelog
 });
 const versionBlock=result.changelog.split('## Changelog')[0];
 const tail=result.changelog.split('## Changelog')[1];
 assert.match(versionBlock,/## \[5\.5\.1\][\s\S]*### 题库来源作者[\s\S]*- SaltGardenia/);
 assert.doesNotMatch(tail,/### 题库来源作者/);
});

test('removes an earlier misplaced source-author section from the global changelog footer',()=>{
 const changelog=[
  '## [5.5.1](link)','',
  '### Bug Fixes','','- Existing fix','',
  '## Changelog','','从 v5.5.0 起管理。','',
  '### 题库来源作者','','- SaltGardenia',''
 ].join('\n');
 const result=backfillReleaseContributors({
  releases:[{tag_name:'v5.5.1',published_at:'2026-11-29T00:00:00Z',body:'old'}],
  readSnapshot:()=>[],
  changelog
 });
 assert.doesNotMatch(result.changelog.split('## Changelog')[1],/### 题库来源作者/);
});

test('native GitHub notes preserve the version block and next version',()=>{
 const before='## 5.30.0 (2026-12-03)\n\n## What\'s Changed\n\n### 新功能\n\n* feat: 测试\n\n**Full Changelog**: https://example.com\n\n## [5.29.0](https://example.com) (2026-12-02)\n\n### 新功能\n\n* 上一版本\n';
 const result=appendChangelogContributors(before,'v5.30.0',['示例贡献者']);
 assert.ok(result.indexOf('Full Changelog')<result.indexOf('### 社区贡献者'));
 assert.ok(result.indexOf('### 社区贡献者')<result.indexOf('## [5.29.0]'));
});

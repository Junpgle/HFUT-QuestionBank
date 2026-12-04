import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('./check-pwa-upgrade.sh',import.meta.url));
test('PWA baseline uses released versions even across rewritten history and rejects future releases',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'pwa-baseline-'));
 const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const commit=(version)=>{
  mkdirSync(join(cwd,'hfut-quiz_cf'),{recursive:true});
  writeFileSync(join(cwd,'hfut-quiz_cf/package.json'),JSON.stringify({version}));
  writeFileSync(join(cwd,'hfut-quiz_cf/package-lock.json'),'{}');
  git('add','.');git('commit','--allow-empty','-m',version);
  return git('rev-parse','HEAD');
 };
 const run=(base='')=>spawnSync('bash',[script,'--baseline-only'],{cwd,encoding:'utf8',env:{...process.env,PWA_BASE_SHA:base}});
 try{
  git('init','-b','main');git('config','user.name','Test');git('config','user.email','test@example.invalid');
  const old=commit('5.37.0');git('tag','v5.37.0');
  git('switch','--orphan','rewritten-release');
  const release=commit('5.38.0');git('tag','v5.38.0');
  commit('5.40.0');git('tag','v5.40.0');
  git('switch','main');const candidate=commit('5.39.0');git('tag','v5.39.0');
  let r=run();assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),'v5.38.0');assert.match(r.stderr,/outside candidate ancestry/);
  r=run(old);assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),old);
  r=run(candidate);assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),'v5.38.0');
  // An invalid tag cannot masquerade as a release with a different package version.
  git('tag','v5.38.9',release);r=run();assert.equal(r.stdout.trim(),'v5.38.0');
  git('tag','-d','v5.37.0','v5.38.0','v5.38.9');
  r=run();assert.notEqual(r.status,0);assert.match(r.stderr,/No valid previous release/);
 }finally{rmSync(cwd,{recursive:true,force:true});}
});

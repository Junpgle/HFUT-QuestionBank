// Run after Vite and Workbox finish. Keep the emergency entry outside precache.
import {cp,readFile,writeFile,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const dist=resolve('dist');
const normal=await readFile(resolve(dist,'index.html'),'utf8');
const safeAssets=resolve(dist,'recovery-assets');
await rm(safeAssets,{recursive:true,force:true});
await cp(resolve(dist,'assets'),safeAssets,{recursive:true});
// HTML remains at the origin root, so public question-bank URLs and all local
// storage keys stay unchanged; relative imports resolve in the parallel graph.
const safe=normal
  .replace(/(\b(?:src|href)=")(?:\.\/|\/)?assets\//g,'$1./recovery-assets/')
  .replace(/<link\b[^>]*\brel=["']manifest["'][^>]*>/gi,'')
  .replace(/<html\b/,'<html data-qbank-safe');
assert.match(safe,/<script\b[^>]*\bsrc="\.\/recovery-assets\/[^"]+\.js"/);
assert.doesNotMatch(safe,/\b(?:src|href)="(?:\.\/|\/)?assets\//);
await writeFile(resolve(dist,'safe.html'),safe);
console.log('Independent recovery entry and asset graph generated.');

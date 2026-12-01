import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  countQuestionRows,
  renderCommunityBankTable,
  replaceGeneratedBlock,
} from './readme-community-banks.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const registryPath = resolve(root, 'hfut-quiz_cf/src/config/community-banks.json');
const readmePath = resolve(root, 'README.md');
const docsPath = resolve(root, 'docs/question-banks.md');
const startMarker = '<!-- QBANK_COMMUNITY_BANKS:START -->';
const endMarker = '<!-- QBANK_COMMUNITY_BANKS:END -->';

const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
if (!Array.isArray(registry)) throw new Error('社区题库注册表不是数组');

const ids = new Set();
const files = new Set();
const banks = registry.map((bank) => {
  if (!bank || typeof bank.id !== 'string' || typeof bank.file !== 'string'
      || basename(bank.file) !== bank.file || !/\.json$/i.test(bank.file)) {
    throw new Error('社区题库注册信息无效');
  }
  if (ids.has(bank.id) || files.has(bank.file)) throw new Error('社区题库 ID 或文件名重复');
  ids.add(bank.id);
  files.add(bank.file);

  const dataPath = resolve(root, 'hfut-quiz_cf/public', bank.file);
  const raw = JSON.parse(readFileSync(dataPath, 'utf8'));
  const actualCount = countQuestionRows(raw);
  if (!Number.isInteger(bank.questionCount) || bank.questionCount !== actualCount) {
    throw new Error('题量与注册表不一致：' + bank.name + '（注册表 ' + bank.questionCount + '，文件 ' + actualCount + '）');
  }
  return { ...bank, questionCount: actualCount };
});

const readme = readFileSync(readmePath, 'utf8');
const nextReadme = replaceGeneratedBlock(
  readme,
  startMarker,
  endMarker,
  renderCommunityBankTable(banks),
);
const docs = readFileSync(docsPath, 'utf8');
const nextDocs = replaceGeneratedBlock(
  docs,
  startMarker,
  endMarker,
  renderCommunityBankTable(banks, '../hfut-quiz_cf/public/'),
);

let changed = false;
if (nextReadme !== readme) {
  writeFileSync(readmePath, nextReadme);
  changed = true;
}
if (nextDocs !== docs) {
  writeFileSync(docsPath, nextDocs);
  changed = true;
}
console.log('社区题库清单同步完成：' + banks.length + ' 套；' + (changed ? '已更新文档。' : '文档已是最新。'));

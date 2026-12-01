import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUBJECTS } from '../hfut-quiz_cf/src/config/quizConfig.js';
import {
  countQuestionRows,
  renderBuiltInBankTable,
  renderCommunityBankTable,
  replaceGeneratedBlock,
} from './readme-community-banks.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const registryPath = resolve(root, 'hfut-quiz_cf/src/config/community-banks.json');
const readmePath = resolve(root, 'README.md');
const docsPath = resolve(root, 'docs/question-banks.md');
const builtInStart = '<!-- QBANK_BUILTIN_BANKS:START -->';
const builtInEnd = '<!-- QBANK_BUILTIN_BANKS:END -->';
const communityStart = '<!-- QBANK_COMMUNITY_BANKS:START -->';
const communityEnd = '<!-- QBANK_COMMUNITY_BANKS:END -->';

function readBank(bank, strictCount = false) {
  if (!bank || typeof bank.id !== 'string' || typeof bank.file !== 'string'
      || basename(bank.file) !== bank.file || !/\.json$/i.test(bank.file)) {
    throw new Error('题库注册信息无效：' + (bank?.id || 'unknown'));
  }
  const dataPath = resolve(root, 'hfut-quiz_cf/public', bank.file);
  const raw = JSON.parse(readFileSync(dataPath, 'utf8'));
  const actualCount = countQuestionRows(raw);
  if (strictCount && Number.isInteger(bank.questionCount) && bank.questionCount !== actualCount) {
    throw new Error('题量与注册表不一致：' + bank.name + '（注册表 ' + bank.questionCount + '，文件 ' + actualCount + '）');
  }
  // 部分来源题库会在运行时过滤 badAnswer 等无效题；有显式 questionCount 时以运行时配置为准。
  return { ...bank, questionCount: Number.isInteger(bank.questionCount) ? bank.questionCount : actualCount };
}

const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
if (!Array.isArray(registry)) throw new Error('社区题库注册表不是数组');

const ids = new Set();
const files = new Set();
const communityBanks = registry.map((bank) => {
  const validated = readBank(bank, true);
  if (ids.has(validated.id) || files.has(validated.file)) throw new Error('社区题库 ID 或文件名重复');
  ids.add(validated.id);
  files.add(validated.file);
  return validated;
});

const configuredCommunityIds = new Set(SUBJECTS.filter(bank => bank.communityBank).map(bank => bank.communityRegistryId || bank.id));
if (configuredCommunityIds.size !== communityBanks.length
    || communityBanks.some(bank => !configuredCommunityIds.has(bank.id))) {
  throw new Error('社区题库注册表与前端 SUBJECTS 配置不一致');
}

const builtInBanks = SUBJECTS.filter(bank => !bank.communityBank).map(bank => readBank(bank));
if (builtInBanks.length + communityBanks.length !== SUBJECTS.length) {
  throw new Error('前端题库配置存在无法归类的条目');
}

const readme = readFileSync(readmePath, 'utf8');
let nextReadme = replaceGeneratedBlock(
  readme,
  builtInStart,
  builtInEnd,
  renderBuiltInBankTable(builtInBanks),
);
nextReadme = replaceGeneratedBlock(
  nextReadme,
  communityStart,
  communityEnd,
  renderCommunityBankTable(communityBanks),
);

const docs = readFileSync(docsPath, 'utf8');
const nextDocs = replaceGeneratedBlock(
  docs,
  communityStart,
  communityEnd,
  renderCommunityBankTable(communityBanks, '../hfut-quiz_cf/public/'),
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
console.log(
  '题库清单同步完成：内置课程 ' + builtInBanks.length + ' 套，社区题库 ' + communityBanks.length + ' 套；'
  + (changed ? '已更新文档。' : '文档已是最新。'),
);

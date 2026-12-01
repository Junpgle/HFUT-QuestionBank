export function countQuestionRows(raw) {
  if (Array.isArray(raw)) return raw.length;
  if (raw && typeof raw === 'object' && Array.isArray(raw.questions)) {
    return raw.questions.length;
  }
  if (raw && typeof raw === 'object') {
    const arrays = Object.values(raw).filter(Array.isArray);
    if (arrays.length) return arrays.reduce((total, rows) => total + rows.length, 0);
  }
  throw new Error('无法识别题库 JSON 结构，不能统计题量');
}

function escapeTableCell(value) {
  return String(value ?? '—')
    .replace(/\r?\n/g, ' ')
    .replace(/\|/g, '\\|')
    .trim() || '—';
}

function bankLink(bank, filePrefix) {
  const label = escapeTableCell(bank.shortName || bank.name) + '（' + bank.questionCount + ' 题）';
  return '[' + label + '](' + filePrefix + bank.file + ')';
}

export function renderBuiltInBankTable(banks, filePrefix = 'hfut-quiz_cf/public/') {
  if (!Array.isArray(banks)) throw new TypeError('内置题库列表必须是数组');
  const ordinary = banks.filter(bank => !(bank.tags || []).includes('智慧马院'));
  const smart = banks.filter(bank => (bank.tags || []).includes('智慧马院'));
  const rowCount = Math.max(ordinary.length, smart.length);
  const rows = Array.from({ length: rowCount }, (_, index) => {
    return '| ' + [
      ordinary[index] ? bankLink(ordinary[index], filePrefix) : '',
      smart[index] ? bankLink(smart[index], filePrefix) : '',
    ].join(' | ') + ' |';
  });
  return [
    '**' + banks.length + ' 套内置课程题库，其中智慧马院题库 ' + smart.length + ' 套。**',
    '',
    '| 普通课程 | 智慧马院 |',
    '| --- | --- |',
    ...rows,
  ].join('\n');
}

export function renderCommunityBankTable(banks, filePrefix = 'hfut-quiz_cf/public/') {
  if (!Array.isArray(banks)) throw new TypeError('社区题库注册表必须是数组');
  if (!banks.length) return '**共 0 套已审核收录的社区题库。**\n\n_暂无社区题库。_';

  const rows = banks.map((bank) => {
    const link = '[' + escapeTableCell(bank.name) + '](' + filePrefix + bank.file + ')';
    return '| ' + [
      link,
      escapeTableCell(bank.category),
      String(bank.questionCount) + ' 题',
      escapeTableCell(bank.source),
      escapeTableCell(bank.contributor),
    ].join(' | ') + ' |';
  });

  return [
    '**共 ' + banks.length + ' 套已审核收录的社区题库。**',
    '',
    '| 题库 | 分类 | 题量 | 来源 | 贡献者 |',
    '| --- | --- | ---: | --- | --- |',
    ...rows,
  ].join('\n');
}

export function replaceGeneratedBlock(source, startMarker, endMarker, content) {
  const startCount = source.split(startMarker).length - 1;
  const endCount = source.split(endMarker).length - 1;
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker);

  if (startCount !== 1 || endCount !== 1 || end < start) {
    throw new Error('README 生成区标记缺失、重复或顺序错误');
  }

  const contentStart = start + startMarker.length;
  return source.slice(0, contentStart) + '\n' + content.trim() + '\n' + source.slice(end);
}

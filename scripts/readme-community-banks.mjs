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

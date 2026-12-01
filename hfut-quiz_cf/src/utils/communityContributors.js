const anonymousNames = new Set(['匿名', '匿名用户', 'anonymous', 'anonymous user']);

export function groupCommunityContributors(banks = []) {
  const groups = new Map();
  const items = Array.isArray(banks) ? banks : [];

  for (const bank of items) {
    const displayName = String(bank?.contributor || '').trim();
    if (!displayName || anonymousNames.has(displayName.toLocaleLowerCase())) continue;

    if (!groups.has(displayName)) {
      groups.set(displayName, {
        displayName,
        banks: [],
        questionCount: 0,
      });
    }

    const group = groups.get(displayName);
    const questionCount = Math.max(0, Number(bank?.questionCount) || 0);
    group.banks.push({
      id: String(bank?.communityRegistryId || bank?.id || bank?.file || bank?.name || group.banks.length),
      name: String(bank?.name || '未命名题库'),
      questionCount,
      file: typeof bank?.file === 'string' ? bank.file : '',
    });
    group.questionCount += questionCount;
  }

  return [...groups.values()].sort((a, b) =>
    b.banks.length - a.banks.length ||
    b.questionCount - a.questionCount ||
    a.displayName.localeCompare(b.displayName, 'zh-CN')
  );
}

export function summarizeCommunityBanks(banks = []) {
  const items = Array.isArray(banks) ? banks : [];
  return {
    bankCount: items.length,
    questionCount: items.reduce((sum, bank) => sum + Math.max(0, Number(bank?.questionCount) || 0), 0),
    contributorCount: groupCommunityContributors(items).length,
  };
}

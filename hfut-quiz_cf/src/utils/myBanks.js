// 显式添加/移除优先于历史学习记录；后续云端历史恢复也不会重新显示已移除题库。
export function readBankChoices(userId, storage = globalThis.localStorage) {
    if (userId == null) return {};
    try {
        const value = JSON.parse(storage.getItem('hf_my_banks_v1:' + userId) || '{}');
        if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
        return Object.fromEntries(Object.entries(value).filter(([, selected]) => typeof selected === 'boolean'));
    } catch { return {}; }
}
export function writeBankChoice(choices, id, added) {
    return { ...choices, [id]: Boolean(added) };
}
export function isMyBank(subject, choices = {}) {
    return Object.hasOwn(choices, subject.id) ? choices[subject.id] : Boolean(subject.hasLearningRecord || subject.lastBrushedTime || subject.brushedCount || subject.masteredCount);
}
export function getBankTags(subject, aiFiles = []) {
    return [...new Set([...(subject.tags || []), ...((Boolean(subject?.hasAiExplanation)||aiFiles.includes(subject.file)||aiFiles.includes(subject.supplement?.file)) ? ['AI 解析'] : [])])];
}
export function filterBanks(subjects, { category = '全部', tag = '全部', query = '' } = {}, aiFiles = []) {
    const needle = query.trim().toLowerCase();
    return subjects.filter(s => {
        const tags = getBankTags(s, aiFiles);
        return (category === '全部' || (s.category || '其他') === category)
            && (tag === '全部' || tags.includes(tag))
            && [s.name, s.shortName, s.description, s.category, ...tags].filter(Boolean).join(' ').toLowerCase().includes(needle);
    });
}

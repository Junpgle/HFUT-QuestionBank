// 题库筛选：课程分类与标签都支持多选，选中多个时取交集；一个都没选（空数组）表示不限制。
import { getBankTags } from './myBanks.js';

export function toggleInSet(list, value) {
    return list.includes(value) ? list.filter(item => item !== value) : [...list, value];
}

// active 为空数组表示「全部」。
export function matchesFacets(subject, { categories = [], tags = [], aiFiles = [] } = {}) {
    const categoryOk = categories.length === 0 || categories.includes(subject.category || '其他');
    const subjectTags = getBankTags(subject, aiFiles);
    const tagOk = tags.length === 0 || tags.every(tag => subjectTags.includes(tag));
    return categoryOk && tagOk;
}

export function filterByFacets(subjects, { categories = [], tags = [], query = '', aiFiles = [] } = {}) {
    const needle = String(query ?? '').trim().toLowerCase();
    return subjects.filter(subject => matchesFacets(subject, { categories, tags, aiFiles })
        && (!needle || [subject.name, subject.shortName, subject.description, subject.category, ...getBankTags(subject, aiFiles)]
            .filter(Boolean).join(' ').toLowerCase().includes(needle)));
}

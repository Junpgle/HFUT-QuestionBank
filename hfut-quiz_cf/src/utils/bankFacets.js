// 题库筛选：分类多选按任一分类命中（OR），标签多选要求全部命中（AND）；两个维度之间取交集。空数组表示不限制。
import { getBankTags } from './myBanks.js';

export function toggleInSet(list, value) {
    return list.includes(value) ? list.filter(item => item !== value) : [...list, value];
}

// active 为空数组表示「全部」。
export function matchesFacets(subject, { categories = [], tags = [], aiFiles = [] } = {}) {
    const selectedCategories = Array.isArray(categories) ? categories : [];
    const selectedTags = Array.isArray(tags) ? tags : [];
    const categoryOk = selectedCategories.length === 0 || selectedCategories.includes(subject.category || '其他');
    const subjectTags = getBankTags(subject, aiFiles);
    const tagOk = selectedTags.length === 0 || selectedTags.every(tag => subjectTags.includes(tag));
    return categoryOk && tagOk;
}

export function filterByFacets(subjects, { categories = [], tags = [], query = '', aiFiles = [] } = {}) {
    const needle = String(query ?? '').trim().toLowerCase();
    return subjects.filter(subject => matchesFacets(subject, { categories, tags, aiFiles })
        && (!needle || [subject.name, subject.shortName, subject.description, subject.category, ...getBankTags(subject, aiFiles)]
            .filter(Boolean).join(' ').toLowerCase().includes(needle)));
}

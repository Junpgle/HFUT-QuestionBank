// 题库收藏：影响题库广场排序和首页已添加题库的先后顺序，不涉及后端与学习记录。
export const SUBJECT_FAVORITES_KEY = 'hf_subject_favorites';

export function readSubjectFavorites(storage = globalThis.localStorage) {
    try {
        const value = JSON.parse(storage?.getItem(SUBJECT_FAVORITES_KEY) || '[]');
        return Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string' && id))] : [];
    } catch { return []; }
}

export function writeSubjectFavorites(ids, storage = globalThis.localStorage) {
    const next = [...new Set(ids.filter(id => typeof id === 'string' && id))];
    try { storage?.setItem(SUBJECT_FAVORITES_KEY, JSON.stringify(next)); } catch { /* 存储不可用时只保留内存状态 */ }
    return next;
}

export function toggleSubjectFavorite(ids, id, storage = globalThis.localStorage) {
    return writeSubjectFavorites(ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id], storage);
}

// 首页默认排序：收藏的题库在前（后收藏的在前），其次按最近刷题时间，其余保持原顺序。
export function sortHomeSubjects(list, favorites) {
    const favoriteIndex = new Map(favorites.map((id, index) => [id, index]));
    return [...list].sort((a, b) => {
        const fa = favoriteIndex.get(a.id), fb = favoriteIndex.get(b.id);
        if (fa !== undefined || fb !== undefined) {
            if (fa === undefined) return 1;
            if (fb === undefined) return -1;
            return fb - fa;
        }
        const ta = a.lastBrushedTime ? new Date(a.lastBrushedTime).getTime() : 0;
        const tb = b.lastBrushedTime ? new Date(b.lastBrushedTime).getTime() : 0;
        return tb - ta;
    });
}

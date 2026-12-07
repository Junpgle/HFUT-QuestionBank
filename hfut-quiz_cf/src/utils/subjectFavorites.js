// 首页题库收藏仅保存在本机；收藏顺序与学习记录相互独立。
export const SUBJECT_FAVORITES_KEY = 'hf_subject_favorites';

function normalizeFavorites(value) {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    return value.filter(id => {
        if (typeof id !== 'string' || !id.trim() || seen.has(id)) return false;
        seen.add(id);
        return true;
    });
}

function defaultStorage() {
    try { return globalThis.localStorage; }
    catch { return null; }
}

export function readSubjectFavorites(storage = defaultStorage()) {
    try {
        const raw = storage?.getItem(SUBJECT_FAVORITES_KEY);
        return raw ? normalizeFavorites(JSON.parse(raw)) : [];
    } catch { return []; }
}

export function writeSubjectFavorites(ids, storage = defaultStorage()) {
    const next = normalizeFavorites(ids);
    try { storage?.setItem(SUBJECT_FAVORITES_KEY, JSON.stringify(next)); }
    catch { /* 存储不可用时仍返回当前会话中的收藏结果。 */ }
    return next;
}

export function toggleSubjectFavorite(ids, id, storage = defaultStorage()) {
    const current = normalizeFavorites(ids);
    if (typeof id !== 'string' || !id.trim()) return current;
    const next = current.includes(id) ? current.filter(value => value !== id) : [...current, id];
    return writeSubjectFavorites(next, storage);
}

// 首页默认排序：收藏在前（后收藏的在前），其次按最近刷题时间，其余保持原顺序。
export function sortHomeSubjects(list, favorites = []) {
    if (!Array.isArray(list)) return [];
    const favoriteIndex = new Map(normalizeFavorites(favorites).map((id, index) => [id, index]));
    return list.map((subject, index) => {
        const parsed = Date.parse(subject?.lastBrushedTime);
        return {
            subject,
            index,
            favoriteIndex: favoriteIndex.get(subject?.id),
            lastBrushed: Number.isFinite(parsed) ? parsed : null,
        };
    }).sort((a, b) => {
        const aFavorite = a.favoriteIndex !== undefined;
        const bFavorite = b.favoriteIndex !== undefined;
        if (aFavorite !== bFavorite) return aFavorite ? -1 : 1;
        if (aFavorite && bFavorite && a.favoriteIndex !== b.favoriteIndex) {
            return b.favoriteIndex - a.favoriteIndex;
        }
        if (a.lastBrushed !== b.lastBrushed) {
            if (a.lastBrushed === null) return 1;
            if (b.lastBrushed === null) return -1;
            return b.lastBrushed - a.lastBrushed;
        }
        return a.index - b.index;
    }).map(item => item.subject);
}

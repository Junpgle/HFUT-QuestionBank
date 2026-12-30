import {canonicalHanziId} from './hanziRevision.js';
import {canonicalInnovationQuestionId, getInnovationEquivalenceGroup} from './innovationDuplicates.js';

// 状态层统一题号：汉字修订别名归并到规范题号；创新创业重复题归并到等价组规范 groupKey。
// 展示、评论、笔记、解析与原始历史记录不经过此函数，保留各自题号。
export const getQuestionStateKey = (id) => canonicalInnovationQuestionId(canonicalHanziId(id));

// 返回等价组全部成员；非重复题返回 [题号]，用于兼容历史摘要与旧记录查询。
export const getQuestionEquivalentIds = (id) => getInnovationEquivalenceGroup(getQuestionStateKey(id));

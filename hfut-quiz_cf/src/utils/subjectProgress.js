import {getQuestionSubjectId} from './questionId.js';
import {activeHanziId} from './hanziRevision.js';

// 历史按最新在前排列。只保留每个题库的首条时间和计数，不复制题目或作答内容。
export function indexSubjectProgress({history,brushedIds,masteredIds,memorizedIds,favoriteIds,wrongIds},nonMastery) {
    const result=new Map();
    function row(id) {
        const subject=getQuestionSubjectId(id);
        if(!result.has(subject))result.set(subject,{brushedCount:0,masteredCount:0,hasLearningRecord:false});
        return result.get(subject);
    }
    for(const entry of history){
        if(!entry?.questionId)continue;
        const item=row(entry.questionId);
        if(!Object.hasOwn(item,'lastBrushedTime')){
            item.lastBrushedTime=entry.timestamp;
            item.hasLearningRecord=Boolean(entry.timestamp);
        }
    }
    for(const id of brushedIds){
        if(!id||!activeHanziId(id))continue;
        const item=row(id);
        item.brushedCount++;
        item.hasLearningRecord=true;
    }
    for(const id of masteredIds){
        if(!id||!activeHanziId(id)||nonMastery.has(id))continue;
        const item=row(id);
        item.masteredCount++;
        item.hasLearningRecord=true;
    }
    for(const list of [memorizedIds,favoriteIds,wrongIds]){
        for(const id of list)row(id).hasLearningRecord=true;
    }
    return result;
}

import {getQuestionStateKey} from './questionStateKey.js';
import {supplementSubject} from './supplementIds.js';
// Duplicate IDs removed from the current Jingang bank; normalize historical progress to retained IDs.
const QUESTION_ID_ALIASES = new Map([
  ['HGD-JINGANG-Q541', 'HGD-JINGANG-Q38'],
  ['HGD-JINGANG-Q542', 'HGD-JINGANG-Q68'],
  ['HGD-JINGANG-Q543', 'HGD-JINGANG-Q69'],
  ['HGD-JINGANG-Q544', 'HGD-JINGANG-Q106'],
  ['HGD-JINGANG-Q545', 'HGD-JINGANG-Q107'],
  ['HGD-JINGANG-Q546', 'HGD-JINGANG-Q155'],
  ['HGD-JINGANG-Q547', 'HGD-JINGANG-Q156'],
  ['HGD-JINGANG-Q548', 'HGD-JINGANG-Q157'],
  ['HGD-JINGANG-Q549', 'HGD-JINGANG-Q207'],
  ['HGD-JINGANG-Q550', 'HGD-JINGANG-Q208'],
  ['HGD-JINGANG-Q551', 'HGD-JINGANG-Q269'],
  ['HGD-JINGANG-Q552', 'HGD-JINGANG-Q270'],
  ['HGD-JINGANG-Q553', 'HGD-JINGANG-Q271'],
  ['HGD-JINGANG-Q554', 'HGD-JINGANG-Q272'],
  ['HGD-JINGANG-Q555', 'HGD-JINGANG-Q273'],
  ['HGD-JINGANG-Q556', 'HGD-JINGANG-Q360'],
  ['HGD-JINGANG-Q557', 'HGD-JINGANG-Q361'],
  ['HGD-JINGANG-Q558', 'HGD-JINGANG-Q362'],
  ['HGD-JINGANG-Q559', 'HGD-JINGANG-Q363'],
  ['HGD-JINGANG-Q560', 'HGD-JINGANG-Q435'],
  ['HGD-JINGANG-Q561', 'HGD-JINGANG-Q436'],
  ['HGD-JINGANG-Q562', 'HGD-JINGANG-Q437'],
  ['HGD-JINGANG-Q563', 'HGD-JINGANG-Q438'],
  ['HGD-JINGANG-Q564', 'HGD-JINGANG-Q439'],
  ['HGD-JINGANG-Q565', 'HGD-JINGANG-Q440'],
  ['HGD-JINGANG-Q566', 'HGD-JINGANG-Q502'],
  ['HGD-JINGANG-Q567', 'HGD-JINGANG-Q503'],
  ['HGD-JINGANG-Q568', 'HGD-JINGANG-Q504'],
  ['HGD-JINGANG-Q569', 'HGD-JINGANG-Q505'],
  ['HGD-JINGANG-Q570', 'HGD-JINGANG-Q506'],
  ['HGD-JINGANG-Q571', 'HGD-JINGANG-Q507'],
  ['HGD-JINGANG-Q572', 'HGD-JINGANG-Q508'],
  ['HGD-JINGANG-Q573', 'HGD-JINGANG-Q509'],
  ['HGD-JINGANG-Q574', 'HGD-JINGANG-Q510'],
  ['HGD-JINGANG-Q575', 'HGD-JINGANG-Q511'],
  ['HGD-JINGANG-Q576', 'HGD-JINGANG-Q512'],
  ['HGD-JINGANG-Q577', 'HGD-JINGANG-Q513'],
]);

export const getQuestionSubjectId = (questionId) => {
  const qid = String(questionId || '');
  if (!qid) return null;
  const supplemental=supplementSubject(qid);if(supplemental)return supplemental;
  const community=qid.match(/^COMM-([a-f0-9]{32})-Q[1-9]\d*$/);
  if(community)return 'community-'+community[1];
  const privateBank=qid.match(/^PRV-([a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?)-Q[1-9]\d*$/);
  if(privateBank)return 'private-'+privateBank[1];
  if (qid.startsWith('custom_')) {
    const idx = qid.lastIndexOf('-Q');
    return idx > 0 ? qid.slice(0, idx) : null;
  }
  const courseQuiz=qid.match(/^CQL-(XINGCE-2026-SPRING|HANZI|CAREER|SOCIOLOGY)-\d+$/);
  if(courseQuiz)return 'cql-'+courseQuiz[1].toLowerCase();
  if (/^MICROFILM-[1-9]\d*$/.test(qid)) return 'microfilm';
  if (qid.startsWith('RELICS-')) return 'cultural-relics';
  if (qid.startsWith('ENG-CUL-')) return 'english-culture';
  if (qid.startsWith('HGD-MG-')) return 'hgdmy-maogai';
  const academy=qid.match(/^HGD-(SIZHENG|MAYUAN|JINGANG|XIGAI|XINGCE|GONGTONGTI)-Q\d+$/);
  if(academy)return 'hgdmy-'+academy[1].toLowerCase();
  if (qid.startsWith('MG-')) return 'maogai';
  if (/^(OLD-|L\d+-)/.test(qid)) return 'innovation';
  return 'innovation';
};

export const normalizeQuestionId = (id) => {
  if (!id) return id;
  const s = String(id).trim();
  if (QUESTION_ID_ALIASES.has(s)) return QUESTION_ID_ALIASES.get(s);
  if (s.startsWith('MG-') || s.startsWith('MG')) {
    const numStr = s.startsWith('MG-') ? s.substring(3) : s.substring(2);
    const num = Number.parseInt(numStr, 10);
    if (!Number.isNaN(num)) {
      return num > 188439 ? `MG-${num - 188439}` : `MG-${num}`;
    }
  }
  if (/^\d+$/.test(s)) {
    const num = Number.parseInt(s, 10);
    if (!Number.isNaN(num)) {
      return num > 188439 ? `MG-${num - 188439}` : `MG-${num}`;
    }
  }
  return getQuestionStateKey(s);
};

const PRIVATE_QUESTION_ID_PATTERN = /^PRV-(?:[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?)-(Q[1-9]\d*)$/;

// 展示用题号：私有题库隐藏完整的 bankId，仅保留 Q<序号>；其余题库保持原样。
export const formatDisplayQuestionId = (questionId) => {
  if (questionId === null || questionId === undefined) return '';
  const qid = String(questionId).trim();
  const match = qid.match(PRIVATE_QUESTION_ID_PATTERN);
  return match ? match[1] : qid;
};

export const normalizeSet = (value) => {
  if (!value) return new Set();
  const setObj = Array.isArray(value)
    ? new Set(value)
    : value instanceof Set
      ? value
      : new Set(Array.from(value));

  const normalized = new Set();
  setObj.forEach((item) => {
    const id = normalizeQuestionId(item);
    if (id) normalized.add(id);
  });
  return normalized;
};

// 状态集合是否命中某题：按等价组 groupKey 查询，组内任一题号共享同一份状态。
export const hasQuestionState = (set, questionId) => Boolean(set?.has?.(getQuestionStateKey(questionId)));

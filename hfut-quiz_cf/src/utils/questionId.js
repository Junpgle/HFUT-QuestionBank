import {canonicalHanziId} from './hanziRevision.js';
import {supplementSubject} from './supplementIds.js';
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
  return canonicalHanziId(id);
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
    normalized.add(normalizeQuestionId(item));
  });
  return normalized;
};

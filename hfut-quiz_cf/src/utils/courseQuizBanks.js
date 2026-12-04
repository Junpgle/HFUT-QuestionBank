import {withMemoryKeywords} from './deriveMemoryKeywords.js';

// 题号使用源文件原始顺序；新增题目必须追加，不得重排。
export const COURSE_QUIZ_BANKS=[
  {
    "id": "cql-hanzi",
    "name": "走进汉字文化",
    "shortName": "走进汉字文化",
    "category": "公共课程",
    "icon": "✍️",
    "questionCount": 228,
    "file": "cql-hanzi.json",
    "sourceUrl": "https://github.com/course-quiz-lab/banks-hfut/blob/main/src/走进汉字文化.json",
    "sourceAuthor": "加勒比水稻、gforoosge",
    "sourceAuthors": ["加勒比水稻", "gforoosge"],
    "revisionSource": "2026-12-04 16:36"
  },
  {
    "id": "cql-career",
    "name": "就业指导",
    "shortName": "就业指导",
    "category": "公共课程",
    "icon": "💼",
    "questionCount": 824,
    "file": "cql-career.json",
    "sourceUrl": "https://github.com/course-quiz-lab/banks-universe/blob/main/src/就业指导题库.json",
    "sourceAuthor": "Excel 导入"
  },
  {
    "id": "cql-sociology",
    "name": "社会学与中国社会（清华大学）",
    "shortName": "社会学与中国社会",
    "category": "公共课程",
    "icon": "📚",
    "questionCount": 223,
    "file": "cql-sociology.json",
    "sourceUrl": "https://github.com/course-quiz-lab/banks-universe/blob/main/src/社会学与中国社会.json",
    "sourceAuthor": "gforoosge"
  }
].map(course=>({
  ...course, courseQuizBank:true, lectures:[{id:1,name:'全部题目'}],
  description:course.id==='cql-hanzi'?'老师 12/4 16:36 修正版 · '+course.questionCount+' 道题':'刷题小站 · '+course.questionCount+' 道题 · 来源题库未划分章节',
  getChapters:bank=>bank[1]?.length?[{id:1,name:'全部题目'}]:[],
  getChapterName:()=> '全部题目',
}));
export function parseCourseQuizBank(raw,subject){
  if(!Array.isArray(raw)||!raw.length||!subject?.courseQuizBank)throw Error('题库格式不正确');
  const ids=new Set();
  return {1:raw.map(q=>{
    const prefix='CQL-'+subject.id.slice(4).toUpperCase()+'-';
    if(!q?.id?.startsWith(prefix)||q.id!==prefix+q.sourceId||ids.has(q.id)||typeof q.question!=='string'||!q.question.trim()||!['single','multiple','judgment'].includes(q.type)||!Array.isArray(q.options)||!q.options.length||q.options.some(o=>typeof o!=='string'||!o.trim())||!Array.isArray(q.rawAnswer)||!q.rawAnswer.length||q.rawAnswer.some(a=>!Number.isInteger(a)||a<0||a>=q.options.length)||new Set(q.rawAnswer).size!==q.rawAnswer.length||(q.type!=='multiple'&&q.rawAnswer.length!==1)||q.lectureId!==1)throw Error('题目结构无效：'+q?.id);
    ids.add(q.id);
    return withMemoryKeywords({...q,explanation:q.explanation||'暂无解析',sourceUrl:q.sourceUrl??subject.sourceUrl,sourceAuthor:q.sourceAuthor??subject.sourceAuthor,sourceLicense:q.sourceLicense??'CC0-1.0'},subject.id,q.explanationCorrection ? undefined : q.memoryKeywords);
  })};
}

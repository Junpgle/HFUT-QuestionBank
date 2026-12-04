import {withMemoryKeywords} from './deriveMemoryKeywords.js';

// Source: SaltGardenia/HFUT-CS-Online, commit 4928fa6a0c2eb95a40123cb068c05fdc897bb33f, CC BY-NC-SA 4.0.
// Source Q IDs remain stable, independent of chapter order and answer metadata.
export const SMART_ACADEMY_BANKS=[
  {
    "id": "hgdmy-sizheng",
    "slug": "sizheng",
    "name": "合工大智慧马院-思想道德与法治",
    "shortName": "马院思修",
    "sourceAuthor": "SaltGardenia",
    "questionCount": 630,
    "lectures": [
      {
        "id": 1,
        "name": "绪论"
      },
      {
        "id": 2,
        "name": "第一章"
      },
      {
        "id": 3,
        "name": "第二章"
      },
      {
        "id": 4,
        "name": "第三章"
      },
      {
        "id": 5,
        "name": "第四章"
      },
      {
        "id": 6,
        "name": "第五章"
      },
      {
        "id": 7,
        "name": "第六章"
      }
    ]
  },
  {
    "id": "hgdmy-mayuan",
    "slug": "mayuan",
    "name": "合工大智慧马院-马克思主义基本原理",
    "shortName": "马院马原",
    "sourceAuthor": "SaltGardenia",
    "questionCount": 621,
    "lectures": [
      {
        "id": 1,
        "name": "导论"
      },
      {
        "id": 2,
        "name": "第一章"
      },
      {
        "id": 3,
        "name": "第二章"
      },
      {
        "id": 4,
        "name": "第三章"
      },
      {
        "id": 5,
        "name": "第四章"
      },
      {
        "id": 6,
        "name": "第五章"
      },
      {
        "id": 7,
        "name": "第六章"
      },
      {
        "id": 8,
        "name": "第七章"
      }
    ]
  },
  {
    "id": "hgdmy-jingang",
    "slug": "jingang",
    "name": "合工大智慧马院-中国近现代史纲要",
    "shortName": "马院近代史纲要",
    "sourceAuthor": "SaltGardenia",
    "questionCount": 527,
    "lectures": [
      {
        "id": 1,
        "name": "第一章"
      },
      {
        "id": 2,
        "name": "第二章"
      },
      {
        "id": 3,
        "name": "第三章"
      },
      {
        "id": 4,
        "name": "第四章"
      },
      {
        "id": 5,
        "name": "第五章"
      },
      {
        "id": 6,
        "name": "第六章"
      },
      {
        "id": 7,
        "name": "第七章"
      },
      {
        "id": 8,
        "name": "第八章"
      },
      {
        "id": 9,
        "name": "第九章"
      },
      {
        "id": 10,
        "name": "第十章"
      }
    ]
  },
  {
    "id": "hgdmy-xigai",
    "slug": "xigai",
    "name": "合工大智慧马院-习近平新时代中国特色社会主义思想概论",
    "shortName": "马院习概",
    "sourceAuthor": "SaltGardenia",
    "questionCount": 450,
    "lectures": [
      {
        "id": 1,
        "name": "第一章"
      },
      {
        "id": 2,
        "name": "第五章"
      },
      {
        "id": 3,
        "name": "第六章"
      },
      {
        "id": 4,
        "name": "第七章"
      },
      {
        "id": 5,
        "name": "第八章"
      },
      {
        "id": 6,
        "name": "第九章"
      },
      {
        "id": 7,
        "name": "第十章"
      },
      {
        "id": 8,
        "name": "第十一章"
      },
      {
        "id": 9,
        "name": "第十二章"
      },
      {
        "id": 10,
        "name": "第十三章"
      },
      {
        "id": 11,
        "name": "第十四章"
      },
      {
        "id": 12,
        "name": "第十五章"
      },
      {
        "id": 13,
        "name": "第十六章"
      },
      {
        "id": 14,
        "name": "第十七章"
      }
    ]
  },
  {
    "id": "hgdmy-xingce",
    "slug": "xingce",
    "name": "合工大智慧马院-形势与政策",
    "shortName": "马院形势与政策",
    "sourceAuthor": "SaltGardenia",
    "questionCount": 450,
    "lectures": [
      {
        "id": 1,
        "name": "第一讲 正确理解和把握习近平党建思想"
      },
      {
        "id": 2,
        "name": "第二讲 科学认识当前经济热点问题"
      },
      {
        "id": 3,
        "name": "第三讲 人工智能一个划时代的重大技术变革"
      },
      {
        "id": 4,
        "name": "第四讲-繁荣互联网条件下新大众文艺"
      },
      {
        "id": 5,
        "name": "第五讲-全面推进美丽中国建设"
      },
      {
        "id": 6,
        "name": "第六讲 构建更加公正合理的全球治理体系"
      }
    ]
  },
  {
    "id": "hgdmy-gongtongti",
    "slug": "gongtongti",
    "name": "合工大智慧马院-中华民族共同体概论",
    "shortName": "马院共同体概论",
    "sourceAuthor": "SaltGardenia",
    "questionCount": 253,
    "lectures": [
      {
        "id": 1,
        "name": "第一讲"
      },
      {
        "id": 2,
        "name": "第三讲"
      },
      {
        "id": 3,
        "name": "第四讲"
      },
      {
        "id": 4,
        "name": "第五讲"
      },
      {
        "id": 5,
        "name": "第六讲"
      },
      {
        "id": 6,
        "name": "第七讲"
      },
      {
        "id": 7,
        "name": "第八讲"
      },
      {
        "id": 8,
        "name": "第九讲"
      },
      {
        "id": 9,
        "name": "第十讲"
      },
      {
        "id": 10,
        "name": "第十一讲"
      },
      {
        "id": 11,
        "name": "第十二讲"
      },
      {
        "id": 12,
        "name": "第十三讲"
      },
      {
        "id": 13,
        "name": "第十四讲"
      },
      {
        "id": 14,
        "name": "第十五讲"
      },
      {
        "id": 15,
        "name": "第十六讲"
      }
    ]
  }
];

export function parseSmartAcademyBank(raw,subject){
  const bank={};
  if(!Array.isArray(raw)||!subject?.smartAcademySlug)return bank;
  const chapterIds=new Map(subject.lectures.map(c=>[c.name,c.id]));
  for(const q of raw){
    if(q?.badAnswer||!q?.id||!q.question||!chapterIds.has(q.chapter))continue;
    const lectureId=chapterIds.get(q.chapter);
    const type=q.type==='judge'?'judgment':q.type==='blank'?'fill':q.type;
    let options=q.options,rawAnswer=Array.isArray(q.answer)?[...q.answer]:[q.answer];
    if(type==='judgment'){options=['正确','错误'];rawAnswer=[q.answer];}
    if(type==='fill'){
      const blankCount=(q.question.match(/\[填空\d+\]|[（(]\s*[)）]|_{3,}/g)||[]).length;
      const answer=String(q.answer);
      // Source uses semicolons for accepted alternatives in one blank.
      options=[blankCount===1?answer.replace(/[;；]/g,' / '):answer];rawAnswer=[0];
    }
    if(!['single','multiple','judgment','fill'].includes(type)||!Array.isArray(options)||!rawAnswer.length||rawAnswer.some(i=>!Number.isInteger(i)||i<0||i>=options.length))continue;
    const question={id:'HGD-'+subject.smartAcademySlug.toUpperCase()+'-'+q.id,type,question:q.question,options,rawAnswer,explanation:q.explanation||'暂无解析',explanationCorrection:q.explanationCorrection,category:q.chapter,lectureId,source:'智慧马院',originalSource:q.source||'学习通·学生自测',sourceId:q.id,sourceUrl:'https://github.com/SaltGardenia/HFUT-CS-Online/blob/4928fa6a0c2eb95a40123cb068c05fdc897bb33f/src/content/quizbank/banks/'+subject.smartAcademySlug+'.json',sourceAuthor:subject.sourceAuthor||'SaltGardenia',sourceLicense:'CC BY-NC-SA 4.0'};
    (bank[lectureId]??=[]).push(withMemoryKeywords(question,subject.id,q.explanationCorrection ? undefined : q.memoryKeywords));
  }
  return bank;
}

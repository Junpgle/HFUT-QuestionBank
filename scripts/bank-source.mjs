import {readFileSync} from 'node:fs';
import {parseCommunityBank} from '../hfut-quiz_cf/src/utils/communityBanks.js';
import {parseInnovationJson} from '../hfut-quiz_cf/src/utils/innovationBank.js';
import {parseMaogaiJson,parseHgdmyMaogaiJson,parseEnglishCultureJson} from '../hfut-quiz_cf/src/maogaiParser.js';
import {parseCulturalRelicsJson} from '../hfut-quiz_cf/src/utils/culturalRelics.js';
import {parseMicrofilmBank} from '../hfut-quiz_cf/src/utils/microfilmBank.js';
import {parseCourseQuizBank} from '../hfut-quiz_cf/src/utils/courseQuizBanks.js';
import {parseSmartAcademyBank} from '../hfut-quiz_cf/src/utils/smartAcademyBanks.js';
export function parseExisting(subject){
 const raw=JSON.parse(readFileSync('hfut-quiz_cf/public/'+subject.file,'utf8'));
 if(subject.communityBank)return parseCommunityBank(raw,subject);
 if(subject.microfilmBank)return parseMicrofilmBank(raw,subject);
 if(subject.courseQuizBank)return parseCourseQuizBank(raw,subject);
 if(subject.smartAcademySlug)return parseSmartAcademyBank(raw,subject);
 if(subject.id==='innovation')return parseInnovationJson(raw);
 if(subject.id==='maogai')return parseMaogaiJson(raw);
 if(subject.id==='hgdmy-maogai')return parseHgdmyMaogaiJson(raw);
 if(subject.id==='english-culture')return parseEnglishCultureJson(raw);
 if(subject.id==='cultural-relics')return parseCulturalRelicsJson(raw);
 throw Error('Unsupported target');
}

export const LEGACY_TARGETS=['innovation','maogai','hgdmy-maogai','english-culture','cultural-relics','microfilm','hgdmy-sizheng','hgdmy-mayuan','hgdmy-jingang','hgdmy-xigai','hgdmy-xingce','hgdmy-gongtongti','cql-hanzi','cql-career','cql-sociology'];
export const isContributionTarget=s=>typeof s==='string'&&(LEGACY_TARGETS.includes(s)||/^community-[a-f0-9]{32}$/.test(s));
export const supplementSubject=id=>{
 const m=typeof id==='string'&&id.match(/^SUP-([a-z0-9-]+)-([a-f0-9]{32})-Q([1-9]\d*)$/);
 return m&&isContributionTarget(m[1])?m[1]:null;
};
export const supplementBelongs=(subject,id)=>!!subject&&supplementSubject(id)===subject;
export const supplementFilename=subject=>{if(!isContributionTarget(subject))throw Error('Invalid supplement subject');return 'supplement-'+subject+'.json';};

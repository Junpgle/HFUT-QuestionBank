// The existing Worker accepts an empty contributor as anonymous.
export function defaultCorrectionName(user){
 return typeof user?.username==='string'?user.username:'';
}
export function correctionAttribution(name,anonymous){
 if(anonymous)return {contributor:'',error:''};
 const alias=typeof name==='string'?name.trim():'';
 if(!alias)return {contributor:'',error:'请填写署名，或勾选匿名提交。'};
 if(alias.length>24||!/^[\p{L}\p{N}_ -]{1,24}$/u.test(alias)||/\d{8,}/.test(alias)){
  return {contributor:'',error:'署名须为 1–24 个字符，仅支持文字、数字、空格、下划线和连字符，不能包含连续 8 位及以上数字。请修改署名或匿名提交。'};
 }
 return {contributor:alias,error:''};
}

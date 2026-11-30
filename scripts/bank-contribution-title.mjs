// 投稿标题仅采用已校验课程名或注册表中的目标名称；不允许用户内容变成多行提交指令。
export function bankContributionTitle(name,count,append=false){
 if(!Number.isSafeInteger(count)||count<1)throw Error('Invalid contribution count');
 const clean=String(name??'').replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu,' ').replace(/@/g,'＠').replace(/[《》]/g,'').replace(/\s+/gu,' ').trim();
 const title=Array.from(clean||'未命名课程').slice(0,80).join('');
 return 'feat(banks): '+(append?'补充':'新增')+'《'+title+'》题库（'+(append?'新增 ':'')+count+' 题）';
}

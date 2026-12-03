import {normalizeGitHubProfile} from '../hfut-quiz_cf/src/utils/communityBankContract.js';
// 只查询固定 GitHub API；使用公开数字 ID 与 login 构造 noreply，不读取私人邮箱。
export async function resolveContributionCoauthor(submission,fetcher=fetch,token=process.env.GH_TOKEN){
 const profile=normalizeGitHubProfile(submission.githubProfile??'');
 if(!profile)return null;
 if(submission.githubCoauthorConsent!==true)throw Error('GitHub co-author consent missing');
 const login=profile.split('/').at(-1);
 const response=await fetcher('https://api.github.com/users/'+login,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Qbank-contribution-bot',...(token?{Authorization:'Bearer '+token}:{})}});
 if(response.status===404)return null;
 if(!response.ok)throw Error('GitHub profile lookup failed: '+response.status);
 const user=await response.json();
 if(user.type!=='User'||user.login?.toLowerCase()!==login||!Number.isSafeInteger(user.id)||user.id<1)return null;
 return {profile:'https://github.com/'+user.login,trailer:'Co-authored-by: '+user.login+' <'+user.id+'+'+user.login+'@users.noreply.github.com>'};
}
export function contributionCommitArgs(title,coauthor){
 return ['commit','-m',title,...(coauthor?['-m',coauthor.trailer]:[])];
}
export function contributionPRBody(body,coauthor){
 return body+(coauthor?'\n\n投稿者自愿提供的 GitHub 主页：'+coauthor.profile+'（账号存在性已核对，归属由投稿者声明）\n\n'+coauthor.trailer:'');
}

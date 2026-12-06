// SQLite CURRENT_TIMESTAMP is UTC without a timezone suffix; ISO timestamps
// already carry their timezone. Format both consistently in the local zone.
export function inviteTimestamp(value){
  if(!value)return null;
  const raw=String(value).trim();
  const date=new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(raw)?raw.replace(' ','T')+'Z':raw);
  return Number.isFinite(date.getTime())?date:null;
}
export function formatInviteTimestamp(value){
  const date=inviteTimestamp(value);
  if(!date)return '—';
  return new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(date);
}
export function classifyInvite(invite,now=Date.now()){
  if(invite.revokedAt)return 'revoked';
  const expires=inviteTimestamp(invite.expiresAt);
  if(expires&&expires.getTime()<=now)return 'expired';
  if(invite.maxUses!=null&&Number(invite.usedCount)>=Number(invite.maxUses))return 'used';
  return 'active';
}
export function groupInvites(invites,now=Date.now()){
  const ordered=[...(invites||[])].sort((a,b)=>(inviteTimestamp(b.createdAt)?.getTime()||0)-(inviteTimestamp(a.createdAt)?.getTime()||0)||String(b.id).localeCompare(String(a.id)));
  const active=[],history=[];
  for(const invite of ordered){
    const status=classifyInvite(invite,now);
    (status==='active'?active:history).push({...invite,status});
  }
  return {active,history};
}

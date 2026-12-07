import {mergeSpans,validSpan,utcDay} from '../../hfut-quiz_cf/src/utils/studyTimeIntervals.js';
const PAGE=30,MAX_SPANS=4096;
export function validateStudyDays(body,now=Date.now()){
  if(!body||!Array.isArray(body.days)||body.days.length>10||
     !(body.before===null||body.before===undefined||Number.isSafeInteger(body.before)))throw Error('无效学习时长请求');
  const seen=new Set(),end=Math.floor(now/1000)+60;
  return body.days.map(row=>{
    if(!row||!Number.isSafeInteger(row.day)||row.day<0||row.day>utcDay(end)||seen.has(row.day)||!Array.isArray(row.spans)||row.spans.length>MAX_SPANS||
       row.spans.some(x=>!validSpan(x,row.day)||x[1]>end||x[2].startsWith('custom_')))throw Error('无效学习时长区间');
    seen.add(row.day);return {day:row.day,spans:mergeSpans(row.spans)};
  });
}
export async function mergeStudyDay(db,uid,day,spans){
  for(let attempt=0;attempt<6;attempt++){
    const row=await db.prepare('SELECT payload,version FROM StudyTimeDays WHERE user_id=? AND day=?').bind(uid,day).first();
    const old=row?JSON.parse(row.payload):[],merged=mergeSpans(old,spans),payload=JSON.stringify(merged);
    if(merged.length>MAX_SPANS||payload.length>200000)throw Error('每日学习区间超出额度');
    if(row&&payload===row.payload)return {day,spans:merged};
    const res=row?await db.prepare('UPDATE StudyTimeDays SET payload=?,version=version+1 WHERE user_id=? AND day=? AND version=?').bind(payload,uid,day,row.version).run():
      await db.prepare('INSERT INTO StudyTimeDays(user_id,day,payload) VALUES(?,?,?) ON CONFLICT(user_id,day) DO NOTHING').bind(uid,day,payload).run();
    if(res.meta?.changes===1)return {day,spans:merged};
  }
  throw Error('学习时长并发更新，请稍后重试');
}
export function registerStudyTimeRoutes(app){
  app.post('/api/study-time/exchange',async c=>{
    c.header('Cache-Control','no-store');
    const uid=c.get('user')?.id;if(!Number.isSafeInteger(uid)||uid<=0)return c.json({error:'请先登录'},401);
    if(!c.get('privacy')?.cloudSync)return c.json({error:'云同步已关闭'},403);
    let body,days;
    try{if(Number(c.req.header('content-length')||0)>300000)return c.json({error:'同步数据过大'},413);const raw=await c.req.text();if(raw.length>300000)return c.json({error:'同步数据过大'},413);body=JSON.parse(raw);days=validateStudyDays(body);}catch(e){return c.json({error:'学习时长请求无效'},400);}
    try{
      const db=c.env.DB,updated=[];
      for(const {day,spans} of days)updated.push(await mergeStudyDay(db,uid,day,spans));
      const before=body.before??utcDay(Math.floor(Date.now()/1000))+2;
      const res=await db.prepare('SELECT day,payload FROM StudyTimeDays WHERE user_id=? AND day<? ORDER BY day DESC LIMIT ?').bind(uid,before,PAGE+1).all();
      const data=res.results||[],rows=data.slice(0,PAGE).map(row=>({day:row.day,spans:JSON.parse(row.payload)}));
      return c.json({success:true,userId:uid,updated,rows,nextBefore:data.length>PAGE?rows.at(-1).day:null});
    }catch(e){
      const msg=String(e?.message||'');
      if(msg.includes('额度'))return c.json({error:msg},413);
      if(msg.includes('并发'))return c.json({error:msg},409);
      console.warn('[Study time] sync failed',e.message);
      return c.json({error:'学习时长云同步暂不可用'},503);
    }
  });
}

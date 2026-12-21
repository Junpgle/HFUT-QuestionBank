import { Resend } from 'resend';

export function verificationMailFrom(env){
  return env.RESEND_FROM_EMAIL?.trim()||'Qbank <noreply@junpgle.dev>';
}

export async function sendVerificationMail(env,mail){
  const key=env.RESEND_API_KEY?.trim();
  if(!key?.startsWith('re_'))throw new Error('邮件服务密钥未配置或格式不正确');
  return new Resend(key).emails.send({...mail,from:verificationMailFrom(env)});
}

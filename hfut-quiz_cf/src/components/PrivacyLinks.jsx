export function PrivacyLinks({account=true,className=''}){
 return <div className={'flex flex-wrap items-center gap-x-4 gap-y-2 py-1 text-xs text-slate-500 dark:text-slate-400 '+(className||'justify-center')}>
  <a href="#/about" className="hover:underline">关于 Qbank</a><a href="#/privacy" className="hover:underline">隐私政策</a><a href="#/terms" className="hover:underline">服务条款</a>{account&&<a href="#/account" className="hover:underline">账号与数据</a>}
 </div>;
}
export function ConsentFields({consent,setConsent,transferConsent,setTransferConsent}){
 return <div className="space-y-3 text-xs leading-relaxed text-slate-500 dark:text-slate-300">
  <label className="flex items-start gap-2"><input type="checkbox" className="mt-0.5 shrink-0" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>我已阅读并同意 <a className="text-blue-500 underline" href="#/privacy" target="_blank" rel="noreferrer">隐私政策</a> 和 <a className="text-blue-500 underline" href="#/terms" target="_blank" rel="noreferrer">服务条款</a>。</span></label>
  <label className="flex items-start gap-2"><input type="checkbox" className="mt-0.5 shrink-0" checked={transferConsent} onChange={e=>setTransferConsent(e.target.checked)}/><span>我单独同意为账号验证及安全保障所需的个人信息可能由 Cloudflare、Resend 在境外处理；仅在启用云同步时处理学习记录，已阅读 <a className="text-blue-500 underline" href="#/privacy" target="_blank" rel="noreferrer">境外处理说明</a>。</span></label>
 </div>;
}

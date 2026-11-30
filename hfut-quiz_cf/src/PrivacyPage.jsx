import {PrivacyLinks} from './components/PrivacyLinks.jsx';
const contact='https://github.com/Junpgle/HFUT-QuestionBank/issues/new';
const privacy=[
 ['适用范围与运营者','Qbank 为 GitHub 用户 Junpgle 个人维护的非官方开源学习工具，与合肥工业大学及教学机构无隶属关系。本政策适用于 Qbank 网站及使用同一账号的配套同步服务。维护者通过项目反馈渠道受理一般隐私咨询；请勿在公开 Issue 中披露邮箱、密码、验证码或学习记录。'],
 ['账号与认证','注册需要用户名、电子邮箱、密码和协议确认，用于身份认证、邮箱激活、登录和找回密码。数据库保存密码哈希、验证状态、注册验证码及有效期，不保存明文密码；注册验证码有效期15分钟，找回密码验证码以带密钥摘要保存，有效期10分钟。登录会生成有效期30天的令牌；注销或重置密码后旧令牌失效。'],
 ['学习记录与云同步','登录并确认账号协议后，可选择仅本地学习或启用云同步，两种方式均解锁在线题库。仅本地学习时，个人学习记录不上传。启用云同步时，普通刷题记录、错题、收藏、掌握状态、答题历史、智能学习事件及考试计划，以及配套扩展学习数据用于跨设备同步。登录用户可独立选择是否参与全站答题统计：请求经账号验证，但仅保留按题汇总的正确/错误次数和选项分布、无账号关联的随机去重标识，不保存新增账号与单题答题事件的关联。关闭统计不影响学习，既有匿名汇总无法按个人撤回。公开评论和贡献解析已停止；旧贡献仅本人可通过认证下载。'],
 ['自愿提交勘误','勘误仅用于纠正内置题库。登录用户可主动提交题目标识、旧解析、建议、理由及自选公开昵称；不上传个人答题记录。提交前单独确认 GitHub（https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement）可能在境外处理并公开展示建议、理由及自选昵称，包括审核前的公开 PR。署名默认填入注册昵称，可自行修改或勾选匿名提交；匿名时不公开注册昵称或自选署名。公开前需主动确认，不要提交个人信息。账号关联仅用于限频、撤回和进度查询，不传至 GitHub。可在待处理时撤回，注销删除 D1 账号关联记录；已公开的 PR、提交历史和第三方副本不能保证完全删除，需联系维护者处理。'],
 ['本地存储与可选功能','浏览器使用 localStorage、IndexedDB、会话存储和 PWA 缓存保存登录状态、题库、个人备注、设置及学习记录。自定义题库与备注主要保存在本地；自行选择第三方 AI 服务时，所提交的题目或提示词会按功能设置发送到该服务，相关处理受其政策约束。请不要导入无权使用的资料或他人个人信息。不注册也可使用本地自定义题库；登录且确认账号所需协议后解锁在线题库，云同步并非在线题库的必要条件。'],
 ['站点统计及安全','匿名访问统计记录随机访问标识及日期，不与账号绑定；在线状态基于登录用户近期心跳。Cloudflare 为网络传输、安全防护及服务运行可能处理请求 IP、设备或浏览器信息和运行日志。密码找回的反滥用限频使用 IP 的带密钥摘要；注销限频记录仅按账号计数。'],
 ['服务商及境外处理','Cloudflare（Workers、D1、Pages）为网站运行、身份认证、安全防护和数据同步提供服务，处理请求信息、账号及学习记录等；Resend 为注册和找回密码发送邮件，处理收件邮箱、验证码邮件内容及投递信息。相关服务可能在中国大陆境外存储、访问或传输数据，存在不同地区法律保护差异；具体处理地区与保留规则取决于服务商和实际配置。网站通过独立选项征求境外处理同意。不同意时可不注册；已注册用户可以在账号与数据中拒绝或撤回全部同意或单独撤回境外处理同意。由于云服务依赖境外基础设施，两种情况均暂停账号服务及所有设备云同步、在线心跳和统计贡献。关闭学习云同步并不等于撤回账号认证所需授权；账号仍可使用在线题库。可通过下方服务商隐私政策了解接收方、联系方式与权利申请方式，或联系维护者协助。'],
 ['保存期限与注销','账号、协议确认及云学习记录在账号存续和提供服务所需期间保存；历史贡献在账号存续期间供本人下载。验证码到期后失效。注销成功后，从在线数据库删除该账号、验证及协议记录、个人学习记录、答题回执、扩展同步、历史评论解析及相关点赞。无法再用旧令牌登录。不再包含账号标识的题目汇总和匿名浏览量统计可继续保留；服务商备份、投递日志和限频安全记录可能在其保留周期内继续保存，不承诺即时删除全部副本。其他设备的本地数据及自行导出的文件需要自行清除。'],
 ['个人权利与联系','你可以在账号与数据页面查看协议版本、确认和撤回记录，重新确认、拒绝或撤回同意、下载自己的云端数据及注销。未同意或撤回后，仅保留身份核验、安全保护及行使个人权利所需的必要处理；旧数据不会继续用于学习同步，保留期间应依法处理删除请求。退出登录仍可使用本地自定义题库。对于访问、更正、复制、删除、撤回同意、解释及投诉等请求，可通过项目反馈联系维护者，要求安排非公开沟通；必要时核验账号归属。撤回同意不影响撤回前依法进行的处理。我们不因同意而限制依法应享有的个人信息权利。'],
 ['未成年人和政策更新','未满14周岁的用户请勿自行注册或提供个人信息；监护人如发现相关情况，可联系维护者处理。本政策如有影响个人权益的重大调整，将更新版本并通过网站提示；需要重新同意的事项应由用户主动确认。']
];
const terms=[
 ['项目性质','Qbank 是个人维护的非官方开源学习辅助工具，不代表学校、课程教师或考试机构。题库、答案和解析仅供学习参考，可能存在错误或遗漏，不保证考试成绩、考试覆盖率或服务永久可用。以正式课程要求、教材和教师说明为准。'],
 ['合理使用','遵守法律、学术诚信及考试规则，不得使用本项目作弊、冒用账号、绕过安全控制、恶意请求接口或干扰服务。不得利用自定义题库导入、分享违法内容、侵权资料或他人个人信息。'],
 ['知识产权','项目源码依仓库许可协议使用。题库、教材及第三方资料的权利归各自权利人，公开可获取不代表可以任意再分发。导入和再利用资料应有相应权利或合法依据。权利人可通过项目反馈提供涉及内容及权利说明，维护者核查后依法处理。'],
 ['账号与数据','请保管密码和验证码。使用云服务应阅读隐私政策及境外处理说明。账号可自行注销，注销将删除账号与关联云端明细且不可恢复；请先备份所需内容。个人备注不公开发布，历史贡献仅本人可下载。'],
 ['服务调整与责任','项目可能因维护、技术故障、第三方服务变化或依法需要而更新、暂停或停止。请定期备份学习资料。依法应承担的责任和用户依法享有的权利不因本条款而被排除。重大条款变化将更新版本并提示用户。'],
 ['反馈与争议','一般问题、纠错和版权反馈可通过项目 GitHub Issue 提交；个人信息或敏感事项请先请求非公开联系渠道，勿直接公开。争议优先友好协商，并依适用法律处理。']
];
export default function PrivacyPage({terms:showTerms=false}){
 const items=showTerms?terms:privacy;
 return <main className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 px-4 py-8 sm:py-12"><article className="max-w-3xl mx-auto"><a href="#/" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">← 返回 Qbank</a><div className="my-6 sm:my-8"><p className="text-xs text-slate-500 mb-2">Qbank · 2026-11-29-v3 版</p><h1 className="text-3xl font-bold tracking-tight">{showTerms?'服务条款':'隐私政策'}</h1></div><div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-8 space-y-7">{items.map(([title,body],i)=><section key={title}><h2 className="text-base font-bold mb-2">{i+1}. {title}</h2><p className="text-sm leading-7 text-slate-600 dark:text-slate-300">{body}</p></section>)}<section className="border-t border-slate-200 dark:border-slate-700 pt-5 text-sm space-y-3"><a href={contact} target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 underline">项目反馈（公开，不提交隐私信息）</a>{!showTerms&&<div className="space-y-2"><p><a className="text-blue-600 dark:text-blue-400 underline" href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noreferrer">Cloudflare 隐私政策</a> · privacyquestions@cloudflare.com</p><p><a className="text-blue-600 dark:text-blue-400 underline" href="https://resend.com/legal/privacy-policy" target="_blank" rel="noreferrer">Resend 隐私政策</a> · privacy@resend.com</p></div>}</section></div><div className="mt-6"><PrivacyLinks/></div></article></main>;
}

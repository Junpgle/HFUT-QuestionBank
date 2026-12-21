import {contributionRateScope,checkContributionIp,checkContributionUser,checkIpRateLimit} from './contribution-rate-limit.js';
import {isContributionTarget} from '../../hfut-quiz_cf/src/utils/supplementIds.js';
import {registerBankContributionRoutes} from './bank-contributions.js';
import {registerPrivateBankRoutes} from './private-banks.js';
import {registerAnnouncementRoutes} from './announcements.js';
import {registeredCommunitySubject} from './community-registry.js';
import {registerCorrectionRoutes} from './question-corrections.js';
import {registerFeedbackRoutes} from './site-feedback.js';
import {registerSiteMetricsRoutes,invalidateRegisteredCount,readOnlineCount} from './site-metrics.js';
import {prepareAnonymousStats} from './anonymous-attempts.js';
import {mergeUserProgress,validateOps} from './progress-merge.js';
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { isQbankPrPreviewOrigin } from './preview-origin.js'
import { sign, verify } from 'hono/jwt'
import bcrypt from 'bcryptjs'
import { createHash, timingSafeEqual } from 'node:crypto'
import { sendVerificationMail } from './email-service.js'
import { registerLearningRoutes } from './learning-sync.js'
import {registerStudyTimeRoutes} from './study-time.js';
import {readResourceGuardState,resourceGuardDecision,resourceProtectionResponse,refreshResourceGuard} from './resource-guard.js';
import { registerSiteSyncRoutes } from './site-sync.js'
import { registerPasswordResetRoutes } from './password-reset.js'
import { authenticateLoginIdentifier } from './login-identifier.js'

import { publicInteractionRetired } from './public-interaction.js'

import { registerAccountPrivacyRoutes, POLICY_VERSION, validConsent, consentStatement, readPrivacyStatus, isAccountRightsPath } from './account-privacy.js';

const app = new Hono()

const authStateCache = new Map();
const AUTH_STATE_CACHE_MS = 20_000;
const AUTH_STATE_STALE_MS = 15 * 60_000;
function cacheAuthState(uid, value) {
  authStateCache.set(String(uid), value);
  if (authStateCache.size > 2000) authStateCache.delete(authStateCache.keys().next().value);
}

// 🔐 统一获取 JWT 密钥
const getJwtSecret = (env) => {
  if (!env?.JWT_SECRET) {
    throw new Error('未配置 JWT_SECRET 环境变量');
  }
  return env.JWT_SECRET;
};

// 🌐 1. 全局 CORS 配置
const allowedOrigins = new Set([
  'https://cxcy.junpgle.me',
  'https://qbank.junpgle.me',
  'https://qbank.junpgle.dev',
  'chrome-extension://ladgbknkfnbpmdfmjffhhbiajjceicip',
])

function isLocalOrigin(origin) {
  try {
    const url = new URL(origin)
    return (url.protocol === 'http:' || url.protocol === 'https:') && (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]')
  } catch {
    return false
  }
}

app.use('*', cors({
  origin: (origin) => {
    if (!origin) return ''

    if (allowedOrigins.has(origin)) {
      return origin
    }

    if (isLocalOrigin(origin) || isQbankPrPreviewOrigin(origin)) {
      return origin
    }

    return ''
  },
  allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  exposeHeaders: ['Content-Length', 'Retry-After'],
  maxAge: 86400,
  credentials: true,
}))

// 🛡️ 2. Auth 统一中间件
app.use('/api/*', async (c, next) => {
  const url = new URL(c.req.url);
  const path = url.pathname;
  const method = c.req.method;

  if (method === 'OPTIONS') return c.text('', 204);
  if (publicInteractionRetired(path)) {
    c.header('Cache-Control','no-store');
    return c.json({error:'公开评论和用户贡献解析已停止'},410);
  }

  // Resource protection runs before authentication and D1 access. The login
  // and status endpoints remain available even in the critical protection tier.
  const guardState = await readResourceGuardState(c.env);
  const guardDecision = resourceGuardDecision(path,method,guardState);
  if (guardDecision?.blocked) {
    const protectedResponse = resourceProtectionResponse(guardState);
    c.header('Cache-Control','no-store');
    c.header('Retry-After',String(protectedResponse.retryAfter));
    return c.json(protectedResponse.body,protectedResponse.status);
  }

  const rateScope=contributionRateScope(path,method);
  if(rateScope){const limited=await checkContributionIp(c,rateScope);if(limited)return limited;}
  if(['/api/login','/api/register','/api/verify-email','/api/password-reset/confirm'].includes(path)){
    const limited=await checkIpRateLimit(c,'QBANK_AUTH_IP_LIMIT','qbank:auth:'+path,'认证请求过于频繁，请约 1 分钟后重试','AUTH_RATE_LIMITED');
    if(limited)return limited;
  }

  // 免登录白名单
  const publicPaths = [
    '/api/login',
    '/api/register',
    '/api/onlineCount',
    '/api/site-metrics/visit',
    '/api/site-metrics',
    '/api/resource-status',
    '/api/verify-email',
    '/api/password-reset/request',
    '/api/password-reset/confirm',
    '/api/getWrongQuestionRanking',
    '/api/recoverOutageStats',
    '/api/SystemConfig',
    '/api/announcements',
    '/api/correction-jobs',
    '/api/feedback-jobs',
    '/api/bank-contribution-jobs'
  ];

  if (publicPaths.includes(path) || (method==='GET' && (path==='/api/private-banks/catalog' || /^\/api\/private-banks\/[a-z0-9-]{1,48}\/trial$/.test(path)))) {
    return await next();
  }

  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: '未授权: 缺少 Token' }, 401);
  }

  let jwtSecret;
  try {
    jwtSecret = getJwtSecret(c.env);
  } catch (e) {
    console.error(`[Config Error] ${path}: ${e.message}`);
    return c.json({ error: '服务端认证配置异常' }, 500);
  }

  const token = authHeader.split(' ')[1];
  let payload;
  try {
    payload = await verify(token, jwtSecret, 'HS256');
  } catch {
    return c.json({ error: '身份过期，请重新登录' }, 401);
  }

  if(rateScope){const limited=await checkContributionUser(c,rateScope,payload.id);if(limited)return limited;}

  const uid=payload.id,now=Date.now();
  const skipAuthCache=path==='/api/account/export'||path==='/api/account/delete'||path==='/api/account/privacy'||path==='/api/account/privacy/withdraw'||path.startsWith('/api/private-banks/');
  let authState=skipAuthCache?null:authStateCache.get(String(uid));
  const cacheStaleOrMismatched=!authState
    || now-(authState.retryAt||authState.cachedAt)>=AUTH_STATE_CACHE_MS
    || Number(authState.tokenVersion)!==Number(payload.token_version||0)
    || !authState.privacy?.accepted;
  if(cacheStaleOrMismatched) {
    try {
      const [account,privacy]=await Promise.all([
        c.env.DB.prepare('SELECT token_version FROM Users WHERE id=? AND email_verified=1').bind(uid).first(),
        readPrivacyStatus(c.env.DB,uid)
      ]);
      if(!account || Number(account.token_version||0)!==Number(payload.token_version||0)) {
        authStateCache.delete(String(uid));
        return c.json({error:'登录状态已失效，请重新登录'},401);
      }
      authState={tokenVersion:Number(account.token_version||0),privacy,cachedAt:now,retryAt:now};
      cacheAuthState(uid,authState);
    } catch {
      // A transient D1 failure is not proof that a valid JWT is invalid.
      // Reuse a recently verified account state rather than logging the user out.
      const fallback=authState||authStateCache.get(String(uid));
      if(!fallback || now-fallback.cachedAt>=AUTH_STATE_STALE_MS) {
        return c.json({error:'身份验证服务暂时不可用，请稍后重试',code:'AUTH_BACKEND_UNAVAILABLE'},503);
      }
      authState={...fallback,retryAt:now};
      cacheAuthState(uid,authState);
    }
  }

  if(!authState || Number(authState.tokenVersion)!==Number(payload.token_version||0)) {
    return c.json({error:'登录状态已失效，请重新登录'},401);
  }
  c.set('user', payload);
  if(!isAccountRightsPath(path)) {
    const privacy=authState.privacy;
    if(!privacy.accepted){c.header('Cache-Control','no-store');return c.json({error:'请先确认账号协议并选择学习方式',code:'PRIVACY_CONSENT_REQUIRED',privacy},403);}
    c.set('privacy',privacy);
    const privateBankContentPath=path==='/api/private-banks'||path.startsWith('/api/private-banks/');
    if(!privacy.cloudSync&&!['/api/sync-all','/api/batchRecord','/api/question-corrections','/api/question-corrections/cancel','/api/bank-contributions','/api/bank-contributions/append','/api/bank-contributions/cancel','/api/feedback','/api/feedback/cancel'].includes(path)&&!privateBankContentPath){c.header('Cache-Control','no-store');return c.json({error:'当前为本地学习模式，云同步已关闭',code:'CLOUD_SYNC_DISABLED',privacy},403);}
  }
  await next();
});

// 🔐 辅助函数
function verifyLegacyPassword(plainPassword, salt, targetHash) {
  try {
    let hash = createHash('sha512');
    hash.update(salt);
    hash.update(plainPassword);
    let value = hash.digest();
    for (let i = 0; i < 512; i++) {
      hash = createHash('sha512');
      hash.update(value);
      value = hash.digest();
    }
    const actual = value.toString('base64');
    if (typeof targetHash !== 'string' || actual.length !== targetHash.length) return false;
    return timingSafeEqual(Buffer.from(actual, 'utf8'), Buffer.from(targetHash, 'utf8'));
  } catch (e) {
    return false;
  }
}

function generateCode() {
  const sample = new Uint32Array(1);
  const ceiling = Math.floor(0x100000000 / 1000000) * 1000000;
  do { crypto.getRandomValues(sample); } while (sample[0] >= ceiling);
  return String(sample[0] % 1000000).padStart(6, '0');
}

const authEncoder = new TextEncoder();
const VERIFY_WINDOW_MS = 15 * 60 * 1000;
const MAX_VERIFY_GUESSES = 5;
const MAX_SYNC_BODY_BYTES = 1_500_000;

async function hmacHex(secret, value) {
  const key = await crypto.subtle.importKey('raw', authEncoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, authEncoder.encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

function sameTextConstantTime(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function readBoundedJson(c, maxBytes = MAX_SYNC_BODY_BYTES) {
  const len = Number(c.req.header('Content-Length') || 0);
  if (len > maxBytes) {
    const err = new Error('请求体过大');
    err.status = 413;
    throw err;
  }
  const raw = await c.req.text();
  if (authEncoder.encode(raw).length > maxBytes) {
    const err = new Error('请求体过大');
    err.status = 413;
    throw err;
  }
  return JSON.parse(raw);
}

function safeParseJsonArray(raw) {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatProgressRow(row) {
  if (!row) return null;
  return {
    brushedIds: safeParseJsonArray(row.brushed_ids),
    memorizedIds: safeParseJsonArray(row.memorized_ids),
    masteredIds: safeParseJsonArray(row.mastered_ids),
    wrongIds: safeParseJsonArray(row.wrong_ids),
    favoriteIds: safeParseJsonArray(row.favorite_ids),
    history: safeParseJsonArray(row.history)
  };
}

// ==========================================
// 🚀 核心功能路由
// ==========================================
// 优化 1: 同步全家桶 (合并心跳 + 进度双向同步 + 答题统计 + 版本检查 + 人数统计)
app.post('/api/sync-all', async (c) => {
  let body;
  try {
    body = await readBoundedJson(c, MAX_SYNC_BODY_BYTES);
  } catch (err) {
    return c.json({ error: err?.status === 413 ? '请求体过大' : '无效请求' }, err?.status === 413 ? 413 : 400);
  }
  try {
    const user = c.get('user');
    let {
      progress = null,
      progressOps = null,
      heartbeat = true,
      stats = null,
      pullProgress = false,
      checkVersion = false
    } = body || {};
    const privacy=c.get('privacy');
    const guardState=await readResourceGuardState(c.env);
    if(guardState.level>=1){heartbeat=false;stats=null;checkVersion=false;}
    if(!privacy.cloudSync&&(progress!==null||progressOps!==null||pullProgress||heartbeat!==false))return c.json({error:'云同步已关闭，请更新客户端',code:'CLOUD_SYNC_DISABLED',privacy},403);
    const now = new Date().toISOString();
    const writeTasks = [];

    let mergedProgress=null,validatedOps=null;
    if(progressOps!==null){
      try{validatedOps=validateOps(progressOps);}catch(e){return c.json({error:e.message},400);}
      mergedProgress=await mergeUserProgress(c.env.DB,user.id,{ops:validatedOps});
    }else if(progress){
      // Old clients do not provide explicit removals. Never overwrite the account with a stale snapshot.
      mergedProgress=await mergeUserProgress(c.env.DB,user.id,{legacy:progress});
    }

    const attemptStats=prepareAnonymousStats(c.env.DB,stats,privacy.shareStats,privacy.statsEpoch);
    const statsStatements = attemptStats.statements;
    if (statsStatements.length > 0) {
      writeTasks.push(...statsStatements);
    }

    if (heartbeat !== false) {
      writeTasks.push(c.env.DB.prepare(
        'INSERT INTO UserPresence (user_id, last_seen) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen = ?'
      ).bind(user.id, now, now));
    }

    if (writeTasks.length > 0) await c.env.DB.batch(writeTasks);

    const readTasks = [];
    if (pullProgress && mergedProgress===null) {
      readTasks.push(c.env.DB.prepare('SELECT * FROM UserProgress WHERE user_id = ?').bind(user.id));
    }
    if (checkVersion) {
      readTasks.push(c.env.DB.prepare("SELECT * FROM SystemConfig WHERE key = 'app_version'"));
    }

    const readResults = readTasks.length ? await c.env.DB.batch(readTasks) : [];
    let idx = 0;
    const responsePayload = { success: true, statsAck: attemptStats.ack };
    responsePayload.resourceStatus=guardState;
    if(guardState.level<1){
      responsePayload.onlineCount=await readOnlineCount(c.env.DB);
    }

    if (mergedProgress!==null) responsePayload.progress=mergedProgress;
    if (validatedOps!==null){responsePayload.progressProtocol=2;responsePayload.ack=validatedOps.map(o=>o.id);}
    if (pullProgress && mergedProgress===null) {
      const progressRow = readResults[idx++]?.results?.[0];
      responsePayload.progress = formatProgressRow(progressRow);
    }

    if (checkVersion) {
      const versionRow = readResults[idx++]?.results?.[0];
      responsePayload.appVersion = versionRow ? { success: true, ...versionRow } : null;
    }

    c.header('Cache-Control','no-store');
    return c.json(responsePayload);
  } catch (e) {
    console.error('[SyncAll Error]', e?.message || e);
    return c.json({ error: '同步服务暂不可用' }, 500);
  }
});

app.get('/api/resource-status', async (c) => {
  const state=await readResourceGuardState(c.env);
  c.header('Cache-Control','public, max-age=30, stale-while-revalidate=30');
  return c.json({success:true,...state});
});

app.get('/api/SystemConfig', async (c) => {
  const key = c.req.query('key');
  if (key !== 'app_version') return c.json({ error: '无效配置项' }, 400);
  try {
    const data = await c.env.DB.prepare("SELECT * FROM SystemConfig WHERE key = ?").bind(key).first();
    c.header('Cache-Control', 'public, max-age=300');
    return c.json({ success: true, ...(data || {}) });
  } catch (e) {
    console.error('[SystemConfig Error]', e?.message || e);
    return c.json({ error: '配置服务暂不可用' }, 503);
  }
});

// 批量提交统计
app.post('/api/batchRecord', async (c) => {
  let results;
  try {
    ({ results } = await c.req.json());
  } catch {
    return c.json({ error: '无效请求' }, 400);
  }
  try {
    const attemptStats=prepareAnonymousStats(c.env.DB,results,c.get('privacy').shareStats,c.get('privacy').statsEpoch);
    const batch=attemptStats.statements;
    if(batch.length)await c.env.DB.batch(batch);
    return c.json({success:true,statsAck:attemptStats.ack});
  } catch (e) {
    console.error('[BatchRecord Error]', e?.message || e);
    return c.json({ error: '统计上报暂不可用' }, 500);
  }
});

// ==========================================
// 🚀 路由：用户系统
// ==========================================

// 1. 注册接口
app.post('/api/register', async (c) => {
  let body;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: '无效请求' }, 400);
  }
  try {
    const { username, password, email, policyVersion, consent, transferConsent } = body || {};
    if (!validConsent({policyVersion,consent,transferConsent})) return c.json({error:'请阅读并同意当前隐私政策、服务条款及单独的境外处理说明'},400);
    const cleanUsername = String(username || '').trim();
    const cleanEmail = String(email || '').trim();
    const rawPassword = String(password || '');

    if (cleanUsername.length < 2 || cleanUsername.length > 32) {
      return c.json({ error: '用户名长度需在 2 到 32 个字符之间' }, 400);
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      return c.json({ error: '密码长度需在 6 到 128 位之间' }, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return c.json({ error: '请输入有效的电子邮箱' }, 400);
    }

    // 1. 数据库逻辑
    const matches = await c.env.DB.prepare('SELECT id, username, email, email_verified, code_expires_at FROM Users WHERE username = ? OR lower(email) = lower(?)').bind(cleanUsername, cleanEmail).all();
    if(matches.results.length>1)return c.json({error:'用户名或邮箱已被使用'},400);
    const exist=matches.results[0];

    if (exist) {
      if (exist.email_verified === 1 || exist.username !== cleanUsername || String(exist.email).toLowerCase() !== cleanEmail.toLowerCase()) return c.json({ error: '用户名或邮箱已被使用' }, 400);
      const existingPwdRow = await c.env.DB.prepare('SELECT password_hash, salt, is_legacy FROM Users WHERE id = ?').bind(exist.id).first();
      const samePassword = existingPwdRow?.password_hash
        ? (existingPwdRow.is_legacy == 1 || (existingPwdRow.salt && existingPwdRow.salt.length > 5)
            ? verifyLegacyPassword(rawPassword, existingPwdRow.salt, existingPwdRow.password_hash)
            : await bcrypt.compare(rawPassword, existingPwdRow.password_hash))
        : false;
      if (!samePassword) {
        return c.json({ error: '该账号尚未完成邮箱验证，请使用原密码重发或通过“忘记密码”验证邮箱' }, 409);
      }
      if (exist.code_expires_at && exist.code_expires_at - Date.now() > 14 * 60 * 1000) {
        return c.json({ error: '验证码发送过于频繁，请 1 分钟后再试' }, 429);
      }
    }

    const code = generateCode();
    const codeHash = 'hmac:' + await hmacHex(getJwtSecret(c.env), 'email-verify-code:' + cleanEmail.toLowerCase() + ':' + code);
    const expiresAt = Date.now() + 15 * 60 * 1000;
    const passwordHash = await bcrypt.hash(rawPassword, 10);

    if (exist) {
      const saved=await c.env.DB.batch([
        c.env.DB.prepare('UPDATE Users SET verification_code = ?, code_expires_at = ? WHERE id = ? AND email_verified=0').bind(codeHash, expiresAt, exist.id),
        consentStatement(c.env.DB,cleanUsername,cleanEmail,codeHash)
      ]);
      if(saved[0]?.meta?.changes!==1)return c.json({error:'账号状态已变化，请重新登录'},409);
    } else {
      await c.env.DB.batch([
        c.env.DB.prepare('INSERT INTO Users (username, password_hash, email, verification_code, code_expires_at, email_verified) VALUES (?, ?, ?, ?, ?, 0)').bind(cleanUsername, passwordHash, cleanEmail, codeHash, expiresAt),
        consentStatement(c.env.DB,cleanUsername,cleanEmail,codeHash)
      ]);
    }

    // 2. 注册和找回密码共用邮件服务配置
    console.log('[Email] Registration verification requested');

    const releaseVerificationCooldown = async () => {
      await c.env.DB.prepare('UPDATE Users SET code_expires_at = ? WHERE lower(email)=lower(?) AND email_verified=0 AND verification_code=?')
        .bind(Date.now() + 14 * 60 * 1000 - 1000, cleanEmail, codeHash).run().catch(() => {});
    };

    try {
      // 在开发阶段继续使用 await 以便捕获具体错误
      const result = await sendVerificationMail(c.env,{
        to: cleanEmail,
        subject: "【J's 通行证】注册验证码",
        html: `
          <div style="font-family: sans-serif; padding: 20px;">
            <h2>您的注册验证码</h2>
            <p style="font-size: 24px; font-weight: bold; color: #2563eb;">${code}</p>
            <p>有效期 15 分钟，请尽快验证。</p>
          </div>
        `
      });

      if (result?.error || !result?.data?.id) {
        console.error('[Resend] Registration delivery failed');
        await releaseVerificationCooldown();
        return c.json({ error: '邮件服务暂不可用，请稍后重试' }, 500);
      }

      console.log("[Resend Success] 邮件已入队");
    } catch {
      console.error('[Resend] Registration delivery exception');
      await releaseVerificationCooldown();
      return c.json({ error: '无法连接邮件服务，请稍后重试' }, 500);
    }

    return c.json({ success: true, message: '验证码已发送' });
  } catch (e) {
    console.error("[Register System Error]", e.message);
    return c.json({ error: '注册系统异常' }, 500);
  }
});

// 2. 邮箱验证接口
app.post('/api/verify-email', async (c) => {
  let body;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: '无效请求' }, 400);
  }
  try {
    const { email, code } = body || {};
    if(typeof email!=='string'||typeof code!=='string'||!/^\d{6}$/.test(code))return c.json({error:'请输入有效邮箱和六位验证码'},400);
    const normalizedEmail=email.trim().toLowerCase();
    const genericError='验证码错误、已过期或尝试次数过多，请重新获取';
    const now=Date.now();

    // 验证接口保持幂等：如果上一次请求已成功但响应丢失，重复提交时直接确认已激活。
    // 先读取账号状态，再计入验证码尝试次数，避免已激活账号被重复请求误报为验证码错误。
    const users=await c.env.DB.prepare('SELECT * FROM Users WHERE lower(email)=lower(?) LIMIT 2').bind(normalizedEmail).all();
    const user=users.results.length===1?users.results[0]:null;
    if(user?.email_verified===1){
      return c.json({success:true,alreadyVerified:true,message:'邮箱此前已验证，账号已激活'});
    }
    if (!user || !user.verification_code || now > user.code_expires_at) return c.json({ error: genericError }, 400);

    const windowStart=now-(now%VERIFY_WINDOW_MS);
    const emailHash=await hmacHex(getJwtSecret(c.env),'email-verify-rate:'+normalizedEmail);
    const rate=await c.env.DB.prepare(
      'INSERT INTO EmailVerificationRate(email_hash,window_start,attempts) VALUES(?,?,1) '+
      'ON CONFLICT(email_hash) DO UPDATE SET attempts=CASE WHEN window_start<? THEN 1 ELSE attempts+1 END, '+
      'window_start=CASE WHEN window_start<? THEN excluded.window_start ELSE window_start END RETURNING attempts'
    ).bind(emailHash,windowStart,windowStart,windowStart).first();
    if((rate?.attempts||0)>MAX_VERIFY_GUESSES)return c.json({error:genericError},429);

    const expectedHmac='hmac:'+await hmacHex(getJwtSecret(c.env),'email-verify-code:'+normalizedEmail+':'+code);
    const stored=String(user.verification_code);
    const matched=stored.startsWith('hmac:')
      ? sameTextConstantTime(stored,expectedHmac)
      : sameTextConstantTime(stored,code);
    if (!matched) return c.json({ error: genericError }, 400);

    const agreed=await c.env.DB.prepare('SELECT policy_version FROM AccountConsents WHERE user_id=?').bind(user.id).first();
    if(agreed?.policy_version!==POLICY_VERSION)return c.json({error:'请返回注册页同意最新协议并重新发送验证码'},400);
    const verified=await c.env.DB.prepare(
        'UPDATE Users SET email_verified = 1, verification_code = NULL, code_expires_at = NULL WHERE id = ? AND email_verified=0 AND verification_code=? AND code_expires_at>?'
    ).bind(user.id,stored,now).run();
    if(verified.meta.changes!==1){
      // 并发请求中另一请求可能已先完成激活；重新读取真实状态并按成功处理。
      const current=await c.env.DB.prepare('SELECT email_verified FROM Users WHERE id=?').bind(user.id).first();
      if(current?.email_verified===1){
        return c.json({success:true,alreadyVerified:true,message:'邮箱已验证，账号已激活'});
      }
      return c.json({error:genericError},400);
    }
    await c.env.DB.prepare('DELETE FROM EmailVerificationRate WHERE email_hash=?').bind(emailHash).run().catch(()=>{});
    invalidateRegisteredCount(c.env.DB);

    return c.json({ success: true, message: '账号已激活' });
  } catch (e) {
    console.error('[VerifyEmail Error]', e?.message || e);
    return c.json({ error: '验证服务暂不可用' }, 500);
  }
});

// 登录
app.post('/api/login', async (c) => {
  let body;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: '无效请求' }, 400);
  }
  try {
    // 保留 username 请求字段，兼容现有网页和扩展客户端。
    const { username, password } = body || {};
    if (typeof password !== 'string' || password.length > 128) {
      return c.json({ error: '用户名、邮箱或密码格式无效' }, 400);
    }
    const isLegacy = user => user.is_legacy == 1 || (user.salt && user.salt.length > 5);
    const user = await authenticateLoginIdentifier(c.env.DB, username, password, async (candidate, secret) => {
      const hash = candidate.password_hash || candidate.password;
      if (!hash) return false;
      return isLegacy(candidate)
        ? verifyLegacyPassword(secret, candidate.salt, hash)
        : bcrypt.compare(secret, hash);
    });

    if (!user) return c.json({ error: '用户名、邮箱或密码错误' }, 401);
    if (user.email_verified === 0) return c.json({ error: '请先完成邮箱验证', needVerify: true }, 403);
    const guardState=await readResourceGuardState(c.env);
    if (isLegacy(user) && guardState.level<1) {
      const oldHash = user.password_hash || user.password;
      const newHash = await bcrypt.hash(password, 10);
      await c.env.DB.prepare('UPDATE Users SET password_hash = ?, salt = NULL, is_legacy = 0 WHERE id = ? AND password_hash = ? AND COALESCE(token_version,0) = ?').bind(newHash, user.id, oldHash, Number(user.token_version||0)).run();
    }

    const token = await sign({
      id: user.id,
      username: user.username,
      token_version: Number(user.token_version||0),
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30
    }, getJwtSecret(c.env), 'HS256');

    const privacy=await readPrivacyStatus(c.env.DB,user.id);
    if(guardState.level>=1||!privacy.accepted||!privacy.cloudSync){
      c.header('Cache-Control','no-store');
      return c.json({success:true,token,user:{id:user.id,username:user.username,email:user.email},privacy,initialProgress:null,resourceStatus:guardState});
    }
    // 优化 3: 登录时捎带进度数据 + 首次心跳 + 在线人数 + 版本信息
    const now = new Date().toISOString();
    const [, progressRes, versionRes] = await c.env.DB.batch([
      c.env.DB.prepare('INSERT INTO UserPresence (user_id, last_seen) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen = ?').bind(user.id, now, now),
      c.env.DB.prepare('SELECT * FROM UserProgress WHERE user_id = ?').bind(user.id),
      c.env.DB.prepare("SELECT * FROM SystemConfig WHERE key = 'app_version'")
    ]);

    const progress = progressRes?.results?.[0];
    const onlineCount = await readOnlineCount(c.env.DB);
    const versionRow = versionRes?.results?.[0];

    c.header('Cache-Control','no-store');
    return c.json({
      success: true,
      token,
      user: { id: user.id, username: user.username, email: user.email },
      privacy,
      initialProgress: formatProgressRow(progress),
      onlineCount,
      appVersion: versionRow ? { success: true, ...versionRow } : null,
      resourceStatus: guardState
    });
  } catch {
    return c.json({ error: '登录服务暂时不可用，请稍后重试',code:'AUTH_BACKEND_UNAVAILABLE' }, 503);
  }
});

// ==========================================
// 公开互动读写接口已退役。历史数据仍可通过本人认证后的只读接口获取。
// ==========================================
// 👤 个人中心路由 (新增，修复 404 问题)
// ==========================================

// 获取我的评论列表
app.get('/api/user/comments', async (c) => {
  c.header('Cache-Control','no-store');
  try {
    const user = c.get('user');
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Comments WHERE user_id = ? ORDER BY created_at DESC LIMIT 200
    `).bind(user.id).all();

    return c.json(results.map(r => ({
      id: r.id,
      questionId: r.question_id,
      content: r.content,
      likes: r.likes,
      createdAt: r.created_at
    })));
  } catch (e) {
    console.error('[UserComments Error]', e?.message || e);
    return c.json({ error: '暂时无法读取评论' }, 503);
  }
});

// 获取我的解析列表
app.get('/api/user/explanations', async (c) => {
  c.header('Cache-Control','no-store');
  try {
    const user = c.get('user');
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Explanations WHERE user_id = ? ORDER BY created_at DESC LIMIT 200
    `).bind(user.id).all();

    return c.json(results.map(r => ({
      id: r.id,
      questionId: r.question_id,
      content: r.content,
      votes: r.votes,
      createdAt: r.created_at
    })));
  } catch (e) {
    console.error('[UserExplanations Error]', e?.message || e);
    return c.json({ error: '暂时无法读取解析' }, 503);
  }
});

// 报表页 3 合 1 聚合接口 (进度 + 我的评论 + 我的解析)
app.get('/api/user/report-bundle', async (c) => {
  c.header('Cache-Control','no-store');
  try {
    const user = c.get('user');
    const [progressRes, commentsRes, explanationsRes] = await c.env.DB.batch([
      c.env.DB.prepare('SELECT * FROM UserProgress WHERE user_id = ?').bind(user.id),
      c.env.DB.prepare('SELECT * FROM Comments WHERE user_id = ? ORDER BY created_at DESC LIMIT 200').bind(user.id),
      c.env.DB.prepare('SELECT * FROM Explanations WHERE user_id = ? ORDER BY created_at DESC LIMIT 200').bind(user.id)
    ]);

    const progressRow = progressRes?.results?.[0];
    return c.json({
      progress: formatProgressRow(progressRow),
      comments: (commentsRes?.results || []).map(r => ({
        id: r.id,
        questionId: r.question_id,
        content: r.content,
        likes: r.likes,
        createdAt: r.created_at
      })),
      explanations: (explanationsRes?.results || []).map(r => ({
        id: r.id,
        questionId: r.question_id,
        content: r.content,
        votes: r.votes,
        createdAt: r.created_at
      }))
    });
  } catch (e) {
    console.error('[ReportBundle Error]', e?.message || e);
    return c.json({ error: '个人报告暂不可用' }, 500);
  }
});

// ==========================================
// 📊 其他系统路由
// ==========================================

const parseOptionStats = raw => { try { return raw ? JSON.parse(raw) : {}; } catch { return {}; } };

app.get('/api/getWrongQuestionRanking', async (c) => {
  try {
    const rawLimit = Number.parseInt(c.req.query('limit') || '20', 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, rawLimit)) : 20;
    const subject = c.req.query('subject');

    const baseSql = "SELECT * FROM QuestionStats WHERE error_count > 0 AND question_id NOT LIKE 'CQL-XINGCE-2026-SPRING-%' AND question_id NOT LIKE 'PRV-%'";
    let querySql = baseSql;
    let params = [];

    if (subject === 'maogai') {
      querySql += " AND question_id LIKE 'MG-%'";
    } else if (subject === 'hgdmy-maogai') {
      querySql += " AND question_id LIKE 'HGD-MG-%'";
    } else if (subject === 'english-culture') {
      querySql += " AND question_id LIKE 'ENG-CUL-%'";
    } else if (subject === 'microfilm') {
      querySql += " AND question_id LIKE 'MICROFILM-%'";
    } else if (subject === 'cultural-relics') {
      querySql += " AND question_id LIKE 'RELICS-%'";
    } else if (['hgdmy-sizheng','hgdmy-mayuan','hgdmy-jingang','hgdmy-xigai','hgdmy-xingce','hgdmy-gongtongti'].includes(subject)) {
      querySql += ' AND question_id LIKE ?';
      params.push('HGD-'+subject.slice(6).toUpperCase()+'-%');
    } else if (["cql-xingce-2026-spring","cql-hanzi","cql-career","cql-sociology"].includes(subject)) {
      querySql += ' AND question_id LIKE ?';
      params.push('CQL-'+subject.slice(4).toUpperCase()+'-%');
    } else if (typeof subject==='string' && subject.startsWith('community-')) {
      if(!await registeredCommunitySubject(subject))return c.json({success:true,ranking:[]});
      querySql += ' AND question_id LIKE ?';
      params.push('COMM-'+subject.slice(10)+'-Q%');
    } else if (subject === 'innovation') {
      querySql += " AND (question_id LIKE 'OLD-%' OR question_id GLOB 'L[0-9]*-*')";
    } else if (subject) {
      c.header('Cache-Control', 'public, max-age=300');
      return c.json({ success: true, ranking: [] });
    }

    if(isContributionTarget(subject)){
      const filter=querySql.slice(baseSql.length).replace(/^ AND /,'');
      if(filter){querySql=baseSql+' AND (('+filter+') OR question_id GLOB ?)';params.push('SUP-'+subject+'-*-Q[0-9]*');}
    }
    querySql += ' ORDER BY error_count DESC LIMIT ?';
    params.push(limit);

    const { results } = await c.env.DB.prepare(querySql).bind(...params).all();
    c.header('Cache-Control', 'public, max-age=300');
    return c.json({
      success: true,
      ranking: results.map((item, i) => ({
        rank: i + 1,
        questionId: item.question_id,
        questionTitle: item.question_title,
        category: item.category,
        errorCount: item.error_count,
        totalAttempts: item.total_attempts,
        errorRate: item.total_attempts > 0 ? Math.round((item.error_count / item.total_attempts) * 100) : 0,
        optionStats: parseOptionStats(item.option_stats)
      }))
    });
  } catch (e) {
    console.error('[WrongRanking Error]', e?.message || e);
    return c.json({ success: false, error: '排行榜暂不可用' }, 500);
  }
});

app.post('/api/heartbeat', async (c) => {
  try {
    const user = c.get('user');
    const now = new Date().toISOString();
    await c.env.DB.prepare('INSERT INTO UserPresence (user_id, last_seen) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen = ?').bind(user.id, now, now).run();
    return c.json({ ok: true });
  } catch (e) {
    console.error('[Heartbeat Error]', e?.message || e);
    return c.json({ error: '心跳更新暂不可用' }, 503);
  }
});

app.get('/api/onlineCount', async (c) => {
  try {
    const count = await readOnlineCount(c.env.DB);
    c.header('Cache-Control', 'no-store');
    return c.json({ count });
  } catch (e) {
    console.error('[OnlineCount Error]', e?.message || e);
    return c.json({ error: '在线人数暂不可用' }, 503);
  }
});

app.get('/api/userProgress', async (c) => {
  c.header('Cache-Control','no-store');
  try {
    const user = c.get('user');
    const res = await c.env.DB.prepare('SELECT * FROM UserProgress WHERE user_id = ?').bind(user.id).first();
    if (!res) return c.json({ found: false });
    return c.json({
      found: true,
      progress: formatProgressRow(res)
    });
  } catch (e) {
    console.error('[UserProgress Error]', e?.message || e);
    return c.json({ error: '进度读取暂不可用' }, 503);
  }
});

app.post('/api/secureSync', async (c) => {
  let d;
  try {
    d = await readBoundedJson(c, MAX_SYNC_BODY_BYTES);
  } catch (err) {
    return c.json({ error: err?.status === 413 ? '请求体过大' : '无效请求' }, err?.status === 413 ? 413 : 400);
  }
  try{
    const user=c.get('user');
    const progress=await mergeUserProgress(c.env.DB,user.id,{legacy:d});
    c.header('Cache-Control','no-store');
    return c.json({success:true,progress});
  }catch(e){
    console.error('[SecureSync Error]', e?.message || e);
    return c.json({error:'进度同步暂不可用'},500);
  }
});

app.post('/api/recoverOutageStats', async (c) => c.json({ success: true }));

// Extension API uses the same /api/* JWT authentication as Question-Bank.
registerSiteSyncRoutes(app)
registerLearningRoutes(app);
registerStudyTimeRoutes(app);
registerSiteMetricsRoutes(app);
const invalidateAuthState = uid => authStateCache.delete(String(uid));
registerPasswordResetRoutes(app,{invalidateRegisteredCount,invalidateAuthState});
registerAccountPrivacyRoutes(app,{bcrypt,verifyLegacyPassword,invalidateRegisteredCount,invalidateAuthState});
registerCorrectionRoutes(app);
registerFeedbackRoutes(app);
registerBankContributionRoutes(app);
registerPrivateBankRoutes(app);
registerAnnouncementRoutes(app);

export default {
  fetch(request,env,ctx){return app.fetch(request,env,ctx);},
  async scheduled(controller,env,ctx){
    const jobs=[refreshResourceGuard(env).catch(()=>{
      console.warn('[Resource guard] Analytics refresh failed; retaining the last known protection state');
    })];
    if(env.DB){
      const now=Date.now();
      const retainDay=new Date(now-7*86400_000+8*3600_000).toISOString().slice(0,10);
      const staleRateWindow=now-86400_000;
      jobs.push(env.DB.prepare('DELETE FROM PrivateBankSessions WHERE expires_at < ?').bind(new Date(now).toISOString()).run().catch(()=>{
        console.warn('[Private bank sessions] Expired session cleanup failed');
      }));
      jobs.push(env.DB.prepare('DELETE FROM SitePageViews WHERE day < ?').bind(retainDay).run().catch(()=>{}));
      jobs.push(env.DB.prepare('DELETE FROM SiteDailyVisitors WHERE day < ?').bind(retainDay).run().catch(()=>{}));
      jobs.push(env.DB.prepare('DELETE FROM PasswordResetIpRate WHERE window_start < ?').bind(staleRateWindow).run().catch(()=>{}));
      jobs.push(env.DB.prepare('DELETE FROM EmailVerificationRate WHERE window_start < ?').bind(staleRateWindow).run().catch(()=>{}));
    }
    const job=Promise.all(jobs);
    if(ctx?.waitUntil)ctx.waitUntil(job);else await job;
  }
}
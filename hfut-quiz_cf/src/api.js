import {privacyRedirect} from './utils/privacyNavigation.js';
import { clearAllInteractionCaches } from './utils/threadCache.js';

import { resolveApiBase, isPreview } from './config/apiEnvironment.js';
import {createTimedRequestCache} from './utils/requestCache.js';
import {PRIVACY_POLICY_VERSION} from './utils/privacyVersion.js';

const preview = isPreview(import.meta.env?.VITE_QBANK_PREVIEW, window.location.hostname);
const API_BASE = resolveApiBase(preview, import.meta.env?.VITE_QBANK_PREVIEW_API_BASE, window.location.hostname);
function requireApiBase() {
  if (!API_BASE) throw new Error('预览环境 API 地址配置无效');
  return API_BASE;
}

const getToken = () => localStorage.getItem('auth_token');

// 请求去重：同一 URL+方法+body 的并发请求只发一次
const inflightRequests = new Map();
// Shared across route/component remounts; auth-scoped list and public catalog have separate TTLs.
const privateBankListCache=createTimedRequestCache(60_000);
const privateBankCatalogCache=createTimedRequestCache(5*60_000);
const announcementCache=createTimedRequestCache(5*60_000);
const invalidatePrivateBankCaches=()=>{privateBankListCache.invalidate();privateBankCatalogCache.invalidate();};

// Session-only fallback used when the Worker cannot verify stored privacy consent.
// It never writes a fabricated consent record to localStorage.
// A persisted login must start with cloud writes paused until its consent is verified.
let cloudSyncPausedForSession = !!getToken();
const CLOUD_SYNC_PATHS = new Set([
  '/sync-all', '/secureSync', '/userProgress', '/user/report-bundle',
  '/learning/exchange', '/learning/events', '/study-time/exchange',
  '/site-sync', '/site-sync/exchange', '/site-sync/course'
]);
const OPTIONAL_BACKEND_PATHS = new Set([
  '/site-metrics', '/site-metrics/visit', '/onlineCount',
  '/getWrongQuestionRanking', '/SystemConfig', '/heartbeat',
  '/batchRecord', '/recoverOutageStats'
]);
function isPausedDuringLocalFallback(endpoint) {
  const path=String(endpoint||'').split('?')[0];
  return CLOUD_SYNC_PATHS.has(path) || path.startsWith('/site-sync/') || OPTIONAL_BACKEND_PATHS.has(path);
}
function localOnlyFallbackError() {
  const error=new Error('后端暂不可用，当前按本地模式运行；云同步和统计暂时暂停，在线题库仍可使用。');
  error.status=503;
  error.code='CLOUD_SYNC_PAUSED_LOCAL_MODE';
  error.localOnly=true;
  return error;
}

const RESOURCE_STATUS_TTL_MS = 5 * 60_000;
let resourceStatusCache = null;
let resourceStatusCheckedAt = 0;
let resourceStatusPromise = null;

function resourceGuardThreshold(endpoint, method = 'GET') {
  const path = String(endpoint || '').split('?')[0];
  const normalizedMethod = String(method || 'GET').toUpperCase();
  if (['/site-metrics','/site-metrics/visit','/onlineCount','/getWrongQuestionRanking','/SystemConfig','/announcements','/heartbeat','/batchRecord'].includes(path)) return 1;
  if (path === '/private-banks' || path.startsWith('/private-banks/')) {
    const isPrivateBankStats = /^\/private-banks\/[^/]+\/(ranking|attempts)$/.test(path);
    if (isPrivateBankStats) return 1;
    const isPrivateBankReadOrStudy = normalizedMethod === 'GET'
      || (normalizedMethod === 'POST' && /^\/private-banks\/[^/]+\/(session|offline-lease)$/.test(path));
    return isPrivateBankReadOrStudy ? 4 : 3;
  }
  if (['/sync-all','/secureSync','/userProgress','/user/report-bundle','/learning/exchange','/learning/events','/study-time/exchange','/site-sync','/site-sync/exchange','/site-sync/course'].includes(path) || path.startsWith('/site-sync/')) return 2;
  if (path.startsWith('/bank-contributions') || path.startsWith('/question-corrections') || path.startsWith('/correction-jobs') || path.startsWith('/bank-contribution-jobs') || path.startsWith('/feedback')) return 3;
  if (!['/login','/register','/verify-email','/resource-status','/account/privacy','/account/privacy/withdraw','/account/delete','/password-reset/request','/password-reset/confirm'].includes(path)) return 4;
  return null;
}

function rememberResourceStatus(status) {
  if (!status || typeof status !== 'object' || !Number.isFinite(Number(status.level))) return null;
  resourceStatusCache=status;
  resourceStatusCheckedAt=Date.now();
  return status;
}

function resourceProtectionError(status) {
  const error=new Error(status?.label ? `服务器资源保护中：${status.label}。本地学习不受影响。` : '服务器资源保护中，云端功能暂时暂停；本地学习不受影响。');
  error.status=503;
  error.code='RESOURCE_PROTECTION_ACTIVE';
  error.resourceStatus=status;
  return error;
}

async function readResourceStatus(force=false) {
  if (!force && resourceStatusCache && Date.now()-resourceStatusCheckedAt<RESOURCE_STATUS_TTL_MS) return resourceStatusCache;
  if (resourceStatusPromise) return resourceStatusPromise;
  resourceStatusPromise=(async()=>{
    try {
      const response=await fetch(requireApiBase()+'/resource-status',{
        method:'GET',
        headers:{Accept:'application/json'},
        cache:'default',
        credentials:'omit'
      });
      if(!response.ok){
        if(resourceStatusCache){resourceStatusCheckedAt=Date.now();return resourceStatusCache;}
        return rememberResourceStatus({level:0,monitorReady:false,unavailable:true});
      }
      const data=await response.json();
      return data?.success ? rememberResourceStatus(data) : (resourceStatusCache||rememberResourceStatus({level:0,monitorReady:false,unavailable:true}));
    } catch {
      if(resourceStatusCache){resourceStatusCheckedAt=Date.now();return resourceStatusCache;}
      return rememberResourceStatus({level:0,monitorReady:false,unavailable:true});
    } finally {
      resourceStatusPromise=null;
    }
  })();
  return resourceStatusPromise;
}

function getRequestKey(endpoint, method, body, skipAuth = false, token = '') {
  return `${method}:${endpoint}:${skipAuth ? 'pub' : 'auth:'+token}:${body ? JSON.stringify(body) : ''}`;
}

export const api = {
  async request(endpoint, method = 'GET', body = null, options = {}) {
    const { skipAuth = false, keepalive = false, cache, timeoutMs = 0 } = options;
    const requestToken = skipAuth ? null : getToken();
    const headers = {};
    if (body !== null && body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (!skipAuth) {
      if (requestToken) headers['Authorization'] = `Bearer ${requestToken}`;
    }

    const safeEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    if (cloudSyncPausedForSession && isPausedDuringLocalFallback(safeEndpoint)) throw localOnlyFallbackError();
    const url = `${requireApiBase()}${safeEndpoint}`;

    const guardThreshold=resourceGuardThreshold(safeEndpoint, method);
    let guardProbe=false;
    if(guardThreshold!==null&&resourceStatusCache&&Number(resourceStatusCache.level)>0){
      const guardFresh=Date.now()-resourceStatusCheckedAt<RESOURCE_STATUS_TTL_MS;
      if(guardFresh&&Number(resourceStatusCache.level)>=guardThreshold)throw resourceProtectionError(resourceStatusCache);
      if(!guardFresh)guardProbe=true;
    }

    // GET 请求去重
    const key = getRequestKey(safeEndpoint, method, body, skipAuth, requestToken);
    if (method === 'GET' && inflightRequests.has(key)) {
      return inflightRequests.get(key);
    }

    const fetchOptions = {
      method,
      headers,
      cache: cache ?? (skipAuth && method === 'GET' ? 'default' : 'no-store'),
      body: body !== null && body !== undefined ? JSON.stringify(body) : null,
    };
    if (keepalive) {
      fetchOptions.keepalive = true;
    }

    // 隐私授权与私有题库读取设置超时，避免弱网或离线时长时间阻塞本地回退。
    const consentRead = method === 'GET' && safeEndpoint === '/account/privacy';
    const requestedTimeout=Number(timeoutMs);
    const requestTimeout=consentRead?6000:Number.isFinite(requestedTimeout)&&requestedTimeout>0?Math.min(30_000,requestedTimeout):0;
    const controller = requestTimeout>0 ? new AbortController() : null;
    if (controller) fetchOptions.signal = controller.signal;
    let timedOut = false;
    const timeoutError = controller ? (() => {
      const err = new Error('请求超时，请检查网络后重试');
      err.code = 'REQUEST_TIMEOUT';
      return err;
    })() : null;
    const timer = controller ? setTimeout(() => {
      timedOut = true;
      controller.abort(timeoutError);
    }, requestTimeout) : null;
    const promise = (async () => {
      let res;
      let responseText;
      try {
        res = await fetch(url, fetchOptions);

        if (res.status === 401 && !skipAuth && safeEndpoint !== '/login') {
          if (getToken() === requestToken) this.logout();
          return null;
        }

        responseText = await res.text();
      } catch (err) {
        if (timedOut) throw timeoutError;
        throw err;
      }
      let data;
      try {
        data = JSON.parse(responseText);
        if(data?.resourceStatus)rememberResourceStatus(data.resourceStatus);
        else if(guardProbe&&res.ok){resourceStatusCache=null;resourceStatusCheckedAt=0;}
      } catch {
        if (!res.ok) {
          const err = new Error(`[${res.status}] ${responseText || '服务器路径不存在'}`);
          err.status = res.status;
          throw err;
        }
        return responseText;
      }

      if (!res.ok) {
        if(data?.code==='RESOURCE_PROTECTION_ACTIVE'&&data?.resourceStatus)rememberResourceStatus(data.resourceStatus);
        if(res.status===403&&data?.privacy&&getToken()===requestToken){this.rememberPrivacy(data.privacy);if(data.code==='PRIVACY_CONSENT_REQUIRED'||data.code==='CLOUD_SYNC_DISABLED')privacyRedirect();}
        const err = new Error(data.error || `请求失败 (状态码: ${res.status})`);
        err.status = res.status;
        throw err;
      }
      return data;
    })();

    if (controller) promise.then(() => clearTimeout(timer), () => clearTimeout(timer));
    if (method === 'GET') {
      inflightRequests.set(key, promise);
      promise.then(() => inflightRequests.delete(key), () => inflightRequests.delete(key));
    }

    return await promise;
  },

  // 2. 登录
  async login(username, password) {
    const data = await this.request('/login', 'POST', { username, password });
    if (data.token) {
      clearAllInteractionCaches();
      invalidatePrivateBankCaches();
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('user_info', JSON.stringify({...data.user,privacy:data.privacy}));
      cloudSyncPausedForSession = data.privacy?.accepted !== true || data.privacy?.cloudSync !== true;
    }
    return data.user;
  },

  async loginWithProgress(username, password) {
    const data = await this.request('/login', 'POST', { username, password });
    if (data.token) {
      clearAllInteractionCaches();
      invalidatePrivateBankCaches();
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('user_info', JSON.stringify({...data.user,privacy:data.privacy}));
      cloudSyncPausedForSession = data.privacy?.accepted !== true || data.privacy?.cloudSync !== true;
    }
    return {...data,user:{...data.user,privacy:data.privacy}};
  },

  // A simple public POST avoids CORS preflight and does not send account tokens.
  async readSiteMetrics() {
    return this.request('/site-metrics','GET',null,{skipAuth:true,cache:'default'});
  },
  async recordSiteVisit(visitId,visitorId=visitId) {
    if(cloudSyncPausedForSession)throw localOnlyFallbackError();
    let guardProbe=false;
    if(resourceStatusCache&&Number(resourceStatusCache.level)>0){
      const guardFresh=Date.now()-resourceStatusCheckedAt<RESOURCE_STATUS_TTL_MS;
      if(guardFresh)throw resourceProtectionError(resourceStatusCache);
      guardProbe=true;
    }
    const response=await fetch(requireApiBase()+'/site-metrics/visit',{
      method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:visitId+'\n'+visitorId,cache:'no-store',credentials:'omit'
    });
    if(!response.ok){
      const failure=await response.json().catch(()=>null);
      if(failure?.code==='RESOURCE_PROTECTION_ACTIVE'&&failure?.resourceStatus){
        rememberResourceStatus(failure.resourceStatus);
        throw resourceProtectionError(failure.resourceStatus);
      }
      throw new Error('站点统计暂不可用');
    }
    const data=await response.json();
    if(data?.resourceStatus)rememberResourceStatus(data.resourceStatus);
    else if(guardProbe){resourceStatusCache=null;resourceStatusCheckedAt=0;}
    if(!data?.success||!Number.isSafeInteger(data.pageViews)||!Number.isSafeInteger(data.todayVisitors)||!Number.isSafeInteger(data.registeredCount))throw new Error('站点统计响应异常');
    return data;
  },

  // 3. 注册 (对应后端 /api/register)
  async register(username, password, email, consent, transferConsent) {
    return await this.request('/register', 'POST', { username, password, email, consent, transferConsent, policyVersion:PRIVACY_POLICY_VERSION }, { skipAuth: true });
  },

  setCloudSyncPaused(paused){cloudSyncPausedForSession=!!paused;},
  isCloudSyncPaused(){return cloudSyncPausedForSession;},
  rememberPrivacy(status){const user=this.getCurrentUser();if(user&&status){const next=JSON.stringify({...user,privacy:status});if(localStorage.getItem('user_info')!==next){localStorage.setItem('user_info',next);window.dispatchEvent(new Event('app_user_changed'));}}return status;},
  async readPrivacyConsent(){const token=getToken();const status=await this.request('/account/privacy');if(token!==getToken())return null;this.rememberPrivacy(status);cloudSyncPausedForSession=status?.accepted!==true||status?.cloudSync!==true;return status;},
  async acceptPrivacyConsent(consent,transferConsent,mode,shareStats){const token=getToken();const status=await this.request('/account/privacy','POST',{consent,transferConsent,mode,shareStats,policyVersion:PRIVACY_POLICY_VERSION});if(token!==getToken())return null;this.rememberPrivacy(status);cloudSyncPausedForSession=status?.accepted!==true||status?.cloudSync!==true;return status;},
  async withdrawPrivacyConsent(scope){const status=await this.request('/account/privacy/withdraw','POST',{scope,confirm:true});cloudSyncPausedForSession=true;return this.rememberPrivacy(status);},
  async exportAccountData(){
    const start=await this.request('/account/export');if(!Array.isArray(start?.sections))throw Error('无法读取数据导出目录');
    const data={exportedAt:new Date().toISOString(),sections:{}};
    for(const section of start.sections){let cursor=0;const items=[];while(cursor!==null){const page=await this.request('/account/export?section='+encodeURIComponent(section)+'&cursor='+cursor);if(!Array.isArray(page?.items)||!(page.nextCursor===null||Number.isSafeInteger(page.nextCursor)&&page.nextCursor>cursor))throw Error('导出数据不完整，请重试');items.push(...page.items);cursor=page.nextCursor;}data.sections[section]=items;}
    return data;
  },
  async deleteAccount(password){return this.request('/account/delete','POST',{password,confirm:true});},

  // 💡 验证邮箱 (对应后端 /api/verify-email)
  async verifyEmail(email, code) {
    return await this.request('/verify-email', 'POST', { email, code }, { skipAuth: true });
  },

  // Question-Bank & extension share the same email-code account recovery.
  async requestPasswordReset(email) {
    return this.request('/password-reset/request','POST',{email},{skipAuth:true});
  },
  async confirmPasswordReset(email, code, newPassword) {
    return this.request('/password-reset/confirm','POST',{email,code,newPassword},{skipAuth:true});
  },

  // 4. 登出
  logout({ reload = true } = {}) {
    cloudSyncPausedForSession=false;
    clearAllInteractionCaches();
    invalidatePrivateBankCaches();
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_info');
    localStorage.removeItem('app_ai_api_settings');
    if (reload) {
      window.location.hash = '/';
      window.location.reload();
    } else {
      window.dispatchEvent(new Event('qbank:reset-workspace'));
      window.dispatchEvent(new Event('app_user_changed'));
    }
  },

  // 5. 获取当前用户信息
  async getResourceStatus(force=false) {
    if(cloudSyncPausedForSession)return resourceStatusCache||{level:0,monitorReady:false,unavailable:true,localOnly:true};
    return force ? await readResourceStatus(true) : resourceStatusCache;
  },
  isResourceProtectionActive(level=1) {
    return !!resourceStatusCache&&Number(resourceStatusCache.level)>=level;
  },

  getCurrentUser() {
    const userStr = localStorage.getItem('user_info');
    if (!userStr) return null;
    try { return JSON.parse(userStr); } catch { return null; }
  },

  getCachedPrivacyConsent() {
    return this.getCurrentUser()?.privacy || null;
  },

  rememberLocalPrivacyConsent(status) {
    const user=this.getCurrentUser();
    if(!user||!status?.localOnly||status.version!==PRIVACY_POLICY_VERSION)return null;
    this.rememberPrivacy(status);
    cloudSyncPausedForSession=true;
    return status;
  },

  acceptLocalPrivacyConsent() {
    const user=this.getCurrentUser();
    if(!user)return null;
    const previous=user.privacy||{};
    const samePolicy=previous.version===PRIVACY_POLICY_VERSION;
    const acceptedAt=new Date().toISOString();
    const status={
      ...previous,
      version:PRIVACY_POLICY_VERSION,
      accepted:true,
      // Local acceptance does not assert that the server has recorded the
      // separate account/cross-border processing consent.
      accountAccepted:samePolicy&&previous.accountAccepted===true,
      mode:'local',
      cloudSync:false,
      shareStats:false,
      state:'accepted',
      localOnly:true,
      source:'offline-local',
      consent:samePolicy&&previous.consent?previous.consent:{
        policy_version:PRIVACY_POLICY_VERSION,
        terms_accepted_at:acceptedAt,
        transfer_consent:false,
        local_only:true
      }
    };
    return this.rememberLocalPrivacyConsent(status);
  },

  // ============================
  // ⬇️ 业务接口
  // ============================

  // 获取在线人数（免鉴权简单请求，无 OPTIONS 预检）
  async getOnlineCount() {
    return await this.request('/onlineCount', 'GET', null, { skipAuth: true });
  },

  // 发送心跳
  async sendHeartbeat() {
    return await this.request('/heartbeat', 'POST');
  },

  // 批量提交错题统计
  async batchRecord(results) {
    return await this.request('/batchRecord', 'POST', { results });
  },

  // 获取评论列表
  async getComments(questionId) {
    return await this.request(`/comments?questionId=${encodeURIComponent(questionId)}`);
  },

  // 发布评论
  async postComment(questionId, content) {
    return await this.request('/comments', 'POST', { questionId, content });
  },

  // 点赞评论
  async likeComment(commentId) {
    return await this.request(`/comments/${commentId}/like`, 'POST');
  },

  // 获取解析列表
  async getExplanations(questionId) {
    return await this.request(`/explanations?questionId=${encodeURIComponent(questionId)}`);
  },

  // 发布解析
  async postExplanation(questionId, content) {
    return await this.request('/explanations', 'POST', { questionId, content });
  },

  // 解析点赞/投赞成票
  async voteExplanation(explanationId) {
    return await this.request(`/explanations/${explanationId}/vote`, 'POST');
  },

  // ============================
  // ⬇️ 聚合与批量接口
  // ============================

  // 批量获取互动数据（替代每题单独调 /thread/:id）
  async batchGetThreads(questionIds) {
    return await this.request('/batch-threads', 'POST', { questionIds });
  },

  // 私有题库：只返回当前账号已解锁的题库；题目正文单独按授权读取。
  async getPrivateBankCatalog({force=false}={}) {
    return privateBankCatalogCache.get('public-catalog',()=>this.request('/private-banks/catalog','GET',null,{skipAuth:true,cache:force?'reload':'default'}),{force});
  },
  async getPrivateBankTrial(bankId) {
    return this.request('/private-banks/'+encodeURIComponent(bankId)+'/trial','GET',null,{skipAuth:true,cache:'no-store'});
  },
  async getPrivateBankListing(bankId) {
    return this.request('/private-banks/'+encodeURIComponent(bankId)+'/listing');
  },
  async savePrivateBankListing(bankId,body) {
    const result=await this.request('/private-banks/'+encodeURIComponent(bankId)+'/listing','PUT',body);
    if(result?.success)invalidatePrivateBankCaches();
    return result;
  },
  async getPrivateBanks({force=false}={}) {
    const token=getToken()||'guest';
    return privateBankListCache.get(token,()=>this.request('/private-banks','GET',null,{timeoutMs:6000}),{force});
  },

  async redeemPrivateBank(code,expectedBankId) {
    const result=await this.request('/private-banks/redeem', 'POST', { code,expectedBankId });
    if(result?.success)invalidatePrivateBankCaches();
    return result;
  },

  async createPrivateBank(payload) {
    const result=await this.request('/private-banks', 'POST', payload);
    if(result?.success)invalidatePrivateBankCaches();
    return result;
  },

  async updatePrivateBank(bankId, payload) {
    const result=await this.request('/private-banks/' + encodeURIComponent(bankId), 'PUT', payload);
    if(result?.success)invalidatePrivateBankCaches();
    return result;
  },

  async getPrivateBankSession(bankId, session) {
    return await this.request('/private-banks/' + encodeURIComponent(bankId) + '/session', 'POST', session, { timeoutMs: 30000 });
  },

  async refreshPrivateBankOfflineLease(bankId, device) {
    return await this.request('/private-banks/' + encodeURIComponent(bankId) + '/offline-lease', 'POST', device, { timeoutMs: 6000 });
  },

  // Private-bank aggregate stats: only opaque question IDs, answer correctness, and optional wrong-choice letters (A-Z) are submitted.
  async submitPrivateBankStats(bankId, results, options = {}) {
    return await this.request('/private-banks/' + encodeURIComponent(bankId) + '/attempts', 'POST', { results }, options);
  },

  async getPrivateBankRanking(bankId, limit = 20) {
    return await this.request('/private-banks/' + encodeURIComponent(bankId) + '/ranking?limit=' + encodeURIComponent(limit));
  },

  async createPrivateBankInvite(bankId, options) {
    return await this.request('/private-banks/' + encodeURIComponent(bankId) + '/invites', 'POST', options);
  },

  async getPrivateBankInvites(bankId) {
    return await this.request('/private-banks/' + encodeURIComponent(bankId) + '/invites');
  },

  async revokePrivateBankInvite(bankId, inviteId) {
    return await this.request('/private-banks/' + encodeURIComponent(bankId) + '/invites/' + encodeURIComponent(inviteId) + '/revoke', 'POST', {});
  },

  async getPrivateBankGrants(bankId) {
    return await this.request('/private-banks/' + encodeURIComponent(bankId) + '/grants');
  },

  async revokePrivateBankGrant(bankId, userId) {
    const result=await this.request('/private-banks/' + encodeURIComponent(bankId) + '/grants/' + encodeURIComponent(userId), 'DELETE');
    if(result?.success)invalidatePrivateBankCaches();
    return result;
  },

  async deletePrivateBank(bankId) {
    const result=await this.request('/private-banks/' + encodeURIComponent(bankId), 'DELETE');
    if(result?.success)invalidatePrivateBankCaches();
    return result;
  },

  async submitPrivateBankCorrection(bankId, payload) {
    return await this.request('/private-banks/' + encodeURIComponent(bankId) + '/corrections', 'POST', payload);
  },

  async getPrivateBankCorrections(bankId) {
    return await this.request('/private-banks/' + encodeURIComponent(bankId) + '/corrections');
  },

  async updatePrivateBankCorrectionStatus(bankId, correctionId, status) {
    const result=await this.request('/private-banks/' + encodeURIComponent(bankId) + '/corrections/' + encodeURIComponent(correctionId) + '/status', 'POST', { status });
    if(result?.success)invalidatePrivateBankCaches();
    return result;
  },

  async getMyPrivateBankCorrections() {
    return await this.request('/private-banks/corrections/mine');
  },

  async cancelPrivateBankCorrection(bankId, correctionId) {
    const result=await this.request('/private-banks/' + encodeURIComponent(bankId) + '/corrections/' + encodeURIComponent(correctionId) + '/cancel', 'POST', {});
    if(result?.success)invalidatePrivateBankCaches();
    return result;
  },

  // 聚合同步（心跳 + 进度双向同步 + 统计 + 版本检查）
  async syncAll(payload, options = {}) {
    return await this.request('/sync-all', 'POST', payload, options);
  },

  // 报表页 3 合 1 聚合（进度 + 我的评论 + 我的解析）
  async getReportBundle() {
    return await this.request('/user/report-bundle');
  },

  // 获取用户进度
  async getUserProgress() {
    return await this.request('/userProgress');
  },

  // 安全同步（备份进度）
  async secureSync(data) {
    return await this.request('/secureSync', 'POST', data);
  },

  // 获取动态公告（公开只读；D1 修改后最多等待五分钟缓存过期即可生效）
  async getAnnouncements({ force = false } = {}) {
    return announcementCache.get('public', () => this.request('/announcements', 'GET', null, {
      skipAuth: true,
      cache: force ? 'no-cache' : 'default'
    }), { force });
  },

  // 获取系统配置（免鉴权简单请求，无 OPTIONS 预检）
  async getSystemConfig(key) {
    return await this.request(`/SystemConfig?key=${encodeURIComponent(key)}`, 'GET', null, { skipAuth: true });
  },

  // 恢复离线统计
  async recoverOutageStats(history) {
    return await this.request('/recoverOutageStats', 'POST', { history });
  },

  // 获取错题排行榜（免鉴权简单请求，无 OPTIONS 预检）
  async getWrongQuestionRanking(limit, subject, force = false) {
    return await this.request(
      `/getWrongQuestionRanking?limit=${encodeURIComponent(limit)}&subject=${encodeURIComponent(subject)}`,
      'GET',
      null,
      { skipAuth: true, cache: force ? 'no-cache' : 'default' }
    );
  },

  // 获取/更新/删除评论
  async deleteComment(commentId) {
    return await this.request(`/comments/${commentId}`, 'DELETE');
  },
  async updateComment(commentId, content) {
    return await this.request(`/comments/${commentId}`, 'PUT', { content });
  },

  // 获取/更新/删除解析
  async deleteExplanation(explanationId) {
    return await this.request(`/explanations/${explanationId}`, 'DELETE');
  },
  async updateExplanation(explanationId, content) {
    return await this.request(`/explanations/${explanationId}`, 'PUT', { content });
  },

  // 用户中心
  async getMyComments() {
    return await this.request('/user/comments');
  },
  async getMyExplanations() {
    return await this.request('/user/explanations');
  },

  // 站内公开反馈
  async submitFeedback(payload) {
    return await this.request('/feedback', 'POST', payload);
  },
  async listFeedback() {
    return await this.request('/feedback', 'GET');
  },
  async cancelFeedback(id) {
    return await this.request('/feedback/cancel', 'POST', { id });
  }
};

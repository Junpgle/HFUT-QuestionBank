import { defineConfig } from 'vite'
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
// A data fingerprint also invalidates updated PR previews before package version changes.
const hash=createHash('sha256');
const aiExplanationFiles=[];
const bankUpdateTimes={};
const bankFilePattern=/^(innovation|maogai_full|hgdmy-[a-z]+|english-culture|cultural-relics|microfilm|cql-[a-z0-9-]+|community-[a-f0-9]{32}|supplement-[a-z0-9-]+)\.json$/;
const bankFiles=readdirSync(new URL('./public/',import.meta.url)).filter(file=>bankFilePattern.test(file)).sort();
for(const file of bankFiles){
  const data=readFileSync(new URL('./public/'+file,import.meta.url));
  hash.update(file).update(data);
  if(data.toString('utf8').includes('【解析由AI生成】')) aiExplanationFiles.push(file);
}
// Use the latest Git commit touching each question-bank file as its update time.
// CI preview builds fetch full history so dates remain correct for unchanged banks too.
try{
  const paths=bankFiles.map(file=>'hfut-quiz_cf/public/'+file);
  const history=execFileSync('git',['log','--format=%ct','--name-only','--',...paths],{
    cwd:fileURLToPath(new URL('../',import.meta.url)),
    encoding:'utf8',
    stdio:['ignore','pipe','ignore']
  });
  let timestamp=null;
  for(const line of history.split(/\r?\n/)){
    const value=line.trim();
    if(/^\d{9,}$/.test(value)){timestamp=Number(value);continue;}
    const prefix='hfut-quiz_cf/public/';
    if(value.startsWith(prefix)){
      const file=value.slice(prefix.length);
      if(!Object.hasOwn(bankUpdateTimes,file)&&Number.isFinite(timestamp))bankUpdateTimes[file]=timestamp;
    }
  }
}catch{
  // Source archives without Git history omit update labels rather than fabricating dates.
}
hash.update(readFileSync(new URL('./src/config/community-banks.json',import.meta.url)));
hash.update(readFileSync(new URL('./src/config/bank-supplements.json',import.meta.url)));
hash.update(readFileSync(new URL('./package.json',import.meta.url)));
const bankCacheVersion=Number.parseInt(hash.digest('hex').slice(0,12),16);
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  define:{
    __QBANK_BANK_CACHE_VERSION__:JSON.stringify(bankCacheVersion),
    __QBANK_AI_EXPLANATION_FILES__:JSON.stringify(aiExplanationFiles),
    __QBANK_BANK_UPDATE_TIMES__:JSON.stringify(bankUpdateTimes)
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['pwa-icon.svg'],
      manifest: {
        name: 'HFUT 刷题系统',
        short_name: 'HFUT刷题',
        description: '多个题库刷题系统',
        theme_color: '#f8fafc',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'any',
        start_url: './index.html',
        scope: './',
        icons: [
          {
            src: 'pwa-icon.svg',
            sizes: '192x192 512x512',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'pwa-icon.svg',
            sizes: '192x192 512x512',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // 后台只安装，用户明确升级或旧页面全部关闭后才接管。
        skipWaiting: false,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: [
          '**/recovery.html',
          '**/assets/404.html',
          '**/safe.html',
          '**/recovery-assets/**',
          '**/assets/mammoth.browser-*.js',
          '**/assets/jszip*.js',
          '**/assets/ReleaseNotes-*.js',
          '**/assets/enZhDict-*.js',
        ],
        // Qbank uses HashRouter: every normal app navigation is served from the precached shell.
        // Explicitly map both / and /index.html so a transient origin failure cannot strand root navigation.
        navigateFallback: 'index.html',
        navigateFallbackAllowlist: [/^\/(?:.*\/)?(?:index\.html)?(?:\?.*)?$/],
        navigateFallbackDenylist: [/^\/api\//, /\/(?:recovery|safe)(?:\.html)?(?:\?|$)/, /[?&]__qbank_refresh=/],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.(?:js|css)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'lazy-assets-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/raw\.githubusercontent\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'github-raw-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'jsdelivr-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          // Do not persist API responses in the service worker (including retired UGC and private archives).
          {
            urlPattern: /\/api\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /^https:\/\/integrate\.api\.nvidia\.com\/.*/i,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],

  // 关键修改：使用相对路径 './'
  // 这样无论在本地，还是部署到 GitHub Pages 的任何子路径，都能正常找到资源
  base: './',
})

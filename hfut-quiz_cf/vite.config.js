import { defineConfig } from 'vite'
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
// A data fingerprint also invalidates updated PR previews before package version changes.
const hash=createHash('sha256');
const aiExplanationFiles=[];
for(const file of readdirSync(new URL('./public/',import.meta.url)).filter(f=>/^(innovation|maogai_full|hgdmy-[a-z]+|english-culture|cultural-relics|microfilm|cql-[a-z0-9-]+|community-[a-f0-9]{32}|supplement-[a-z0-9-]+)\.json$/.test(f)).sort()){
  const data=readFileSync(new URL('./public/'+file,import.meta.url));
  hash.update(file).update(data);
  if(data.toString('utf8').includes('【解析由AI生成】')) aiExplanationFiles.push(file);
}
hash.update(readFileSync(new URL('./src/config/community-banks.json',import.meta.url)));
hash.update(readFileSync(new URL('./src/config/bank-supplements.json',import.meta.url)));
hash.update(readFileSync(new URL('./package.json',import.meta.url)));
const bankCacheVersion=Number.parseInt(hash.digest('hex').slice(0,12),16);
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  define:{__QBANK_BANK_CACHE_VERSION__:JSON.stringify(bankCacheVersion),__QBANK_AI_EXPLANATION_FILES__:JSON.stringify(aiExplanationFiles)},
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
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
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallbackDenylist: [/^\/api\//, /[?&]__qbank_refresh=/],
        runtimeCaching: [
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

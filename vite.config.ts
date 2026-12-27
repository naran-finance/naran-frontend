import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { siteOrigin, withShareOrigin } from './src/lib/pageMeta.ts'

// 배포처럼 같은 origin의 /api를 쓰려면 API_PROXY_TARGET(예: http://localhost:8080)을 주고
// VITE_API_BASE_URL=/api로 띄운다. e2e(omf-e2e)는 이 방식으로 BASE_URL 하나만 받는다.
const apiProxy = process.env.API_PROXY_TARGET
  ? { '/api': { target: process.env.API_PROXY_TARGET, changeOrigin: true } }
  : undefined

// 화면 오류에 붙는 배포 표시(VITE_RELEASE). 따로 주지 않으면 CI가 알려 주는 커밋 번호의 앞자리를 쓴다.
if (!process.env.VITE_RELEASE && process.env.GITHUB_SHA) {
  process.env.VITE_RELEASE = process.env.GITHUB_SHA.slice(0, 12)
}

// 대표 주소(canonical)에 쓰는 사이트 주소. 정적 HTML을 만드는 단계(scripts/prerender.mjs)와 같은 SITE_URL을 화면에도 넘긴다.
if (!process.env.VITE_SITE_URL && process.env.SITE_URL) {
  process.env.VITE_SITE_URL = process.env.SITE_URL
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // SITE_URL이 있으면 index.html의 공유 그림 주소를 절대 주소로 적는다.
    { name: 'share-image-origin', transformIndexHtml: html => withShareOrigin(html, siteOrigin(process.env.VITE_SITE_URL)) },
  ],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
})

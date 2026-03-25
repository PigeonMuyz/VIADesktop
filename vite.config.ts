import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // GitHub Pages 部署时使用仓库名作为 base path
  // Tauri 本地开发时不需要 base
  base: process.env.GITHUB_ACTIONS ? '/VIADesktop/' : '/',
})

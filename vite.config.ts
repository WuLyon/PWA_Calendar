import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const buildTimestamp = new Date().toISOString();

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src/workers',
      filename: 'sw.ts',
      injectRegister: false,
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}']
      },
      devOptions: {
        enabled: true,
        type: 'module'
      },
      manifest: {
        name: 'PWA 日历备忘录',
        short_name: '日历备忘录',
        description: '本地优先的跨平台日历与备忘录 PWA',
        lang: 'zh-CN',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        categories: ['productivity', 'utilities'],
        icons: [
          {
            src: '/icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any'
          },
          {
            src: '/icons/maskable-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'maskable'
          }
        ],
        shortcuts: [
          {
            name: '新建日程',
            short_name: '日程',
            url: '/?action=new-event',
            icons: [{ src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }]
          },
          {
            name: '新建便签',
            short_name: '便签',
            url: '/?action=new-note',
            icons: [{ src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }]
          }
        ]
      }
    })
  ],
  define: {
    __APP_VERSION__: JSON.stringify(`0.1.0-${buildTimestamp}`)
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: []
  }
});

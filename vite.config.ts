import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Your Cloudflare Web Analytics token (Web Analytics > Manage site in the dashboard).
// It isn't a secret: it ends up in the page's HTML anyway, and Cloudflare only accepts
// it from tancheeyang.com. While it's empty, no analytics script is added.
const CF_WEB_ANALYTICS_TOKEN = 'dc6a2f7e269d4c53b40e821e33cb2f0c'

// A tiny Vite plugin. During `npm run build` it adds Cloudflare's analytics script
// just before </body>. `npm run dev` skips it, so working locally never counts as a visit.
function cloudflareWebAnalytics(token: string): Plugin {
  return {
    name: 'cloudflare-web-analytics',
    apply: 'build',
    transformIndexHtml(html: string) {
      if (!token) return html
      const script = `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${token}"}'></script>`
      return html.replace('</body>', `  ${script}\n  </body>`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // The .env file for this mode (.env.development for `npm run dev`). The config file
  // runs before Vite fills in import.meta.env, so it reads the file itself.
  const env = loadEnv(mode, process.cwd())

  return {
    plugins: [
      react(),
      tailwindcss(),
      cloudflareWebAnalytics(CF_WEB_ANALYTICS_TOKEN),
      // The installed app's service worker (src/sw.ts): it keeps the app's own files on the phone so the
      // app opens without signal. "injectManifest" builds our own worker and writes the list of the
      // build's files into it; the plugin's generated worker, manifest and registration script are off
      // (public/manifest.webmanifest stays, and lib/appWorker.ts registers the worker in the installed
      // app only). npm run dev has no worker, so developing never serves stale files.
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        injectRegister: false,
        manifest: false,
        injectManifest: {
          // The app itself: code, styles, fonts and icons. Not the gallery pictures, the résumé or the
          // link-preview image, which the app doesn't need to open.
          globPatterns: ['**/*.{js,css,html,woff2}', 'icon-*.png', 'apple-touch-icon*.png', 'favicon.svg'],
          // Left out as well: the map (1.6 MB, and useless offline, since its tiles come from the internet)
          // and the font files for scripts the site doesn't use (the browser never asks for them)
          globIgnores: [
            '**/useMapLibre-*',
            '**/maplibre-gl-worker-*',
            '**/RouteMap-*',
            '**/ZoneMap-*',
            '**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-wght-*',
          ],
        },
      }),
    ],
    server: {
      // For testing on a phone (`npm run dev:phone`): the phone can't reach the API at
      // localhost, because that's the phone itself. So when the site is opened from
      // another device, it calls /api on the dev server, and Vite passes those calls on
      // to the API on this computer. To the phone it's all one address, so there's no
      // CORS and the login cookie just works. Only the dev server does this: a build
      // has no server, and the live site calls api.tancheeyang.com as always.
      proxy: {
        '/api': env.VITE_API_URL || 'http://localhost:5016',
      },
    },
  }
})

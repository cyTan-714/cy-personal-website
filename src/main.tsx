import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
// Self-hosted fonts: installed from npm and served with the site, so no requests to Google
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import './index.css'
// Set up translations before the app renders
import './i18n'
import App from './App.tsx'
import { holdInstallPrompt } from './lib/install'
import { openOnHome } from './lib/installedApp'

// The installed app starts on Home, whichever page it was added from
openOnHome()
// Chrome's own install offer waits for the Install button on More (Android)
holdInstallPrompt()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* BrowserRouter keeps the page in sync with the URL in the address bar */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)

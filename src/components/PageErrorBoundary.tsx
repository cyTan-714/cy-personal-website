import { Component, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { allowReload } from '../lib/lazyPage'
import { secondaryButton } from './buttonStyles'

type Props = {
  resetKey: string // the page's address: going to another page clears the error
  children: ReactNode
}

type State = { failed: boolean; key: string }

// Catches a page that couldn't load or crashed while drawing, so the menu and the rest of the site
// stay usable and the page says what happened, instead of the whole screen going blank. React only
// offers this as a class component (it has no hook for it): getDerivedStateFromError notes the
// failure, and render shows the message instead of the page.
export default class PageErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, key: this.props.resetKey }

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true }
  }

  // A new address means a new page to try, so the message from the last one goes
  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey !== state.key ? { failed: false, key: props.resetKey } : null
  }

  render() {
    return this.state.failed ? <PageFailed /> : this.props.children
  }
}

function PageFailed() {
  const { t } = useTranslation()
  const offline = typeof navigator !== 'undefined' && !navigator.onLine

  function tryAgain() {
    allowReload()
    window.location.reload()
  }

  return (
    <div role="alert" className="max-w-xl">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{t('app.pageFailed')}</h1>
      <p className="mt-2">{offline ? t('app.offline') : t('app.pageFailedHint')}</p>
      <button type="button" onClick={tryAgain} className={`${secondaryButton} mt-4`}>
        {t('app.tryAgain')}
      </button>
    </div>
  )
}

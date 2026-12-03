import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { rowIconButton } from './buttonStyles'

type Props = {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode // buttons that stay at the bottom while the content scrolls
}

// A pop-up window over the page, built on the browser's own <dialog> element. Opening it
// with showModal() gives a lot for free: the page behind can't be clicked or tabbed to,
// Esc closes it, and focus moves into it. On phones it fills the screen.
// The parent shows it by rendering it, and closes it by not rendering it any more.
export default function Dialog({ title, onClose, children, footer }: Props) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // Open it as soon as it's on the page. Talking to the browser's dialog is outside
  // React, so it happens in an effect.
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // After Esc the browser closes the dialog itself, then tells us here
      onClose={onClose}
      // open:flex rather than flex: a closed <dialog> has to stay hidden
      className="m-auto w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-700 shadow-xl backdrop:bg-slate-950/60 open:flex open:flex-col max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:rounded-none max-sm:border-0 sm:max-h-[calc(100dvh-4rem)] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
    >
      <div className="flex items-center gap-3 border-b border-slate-200 py-2 pr-2 pl-5 dark:border-slate-800">
        <h2 id={titleId} className="min-w-0 flex-1 truncate text-lg font-semibold text-slate-900 dark:text-white">
          {title}
        </h2>
        <button type="button" onClick={onClose} aria-label={t('dialog.close')} className={rowIconButton}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>
      {/* min-h-0 lets this part shrink and scroll: flex items never shrink below their content otherwise */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer && <div className="border-t border-slate-200 px-5 py-3 dark:border-slate-800">{footer}</div>}
    </dialog>
  )
}

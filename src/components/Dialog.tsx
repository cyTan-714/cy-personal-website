import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { rowIconButton } from './buttonStyles'

type Props = {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode // buttons that stay at the bottom while the content scrolls
  sheet?: boolean // on phones, a sheet up from the bottom (as tall as it needs) instead of the whole screen
  bare?: boolean // no title bar: the content draws its own heading and way out (the tour); title still names it
  rise?: boolean // fades and slides up as it opens, unless the visitor asked for less motion
  wood?: boolean // a wooden board, like the island's signs, instead of a plain window
  board?: boolean // the same wooden board, for lists and forms: what's in it gets the cream board's colours, day and night
  tall?: boolean // on phones a sheet keeps its height, so a list you search doesn't make it jump
  closeOnBackdrop?: boolean // a click on the dimmed page around it closes it too (for pickers with nothing to lose)
}

// A pop-up window over the page, built on the browser's own <dialog> element. Opening it
// with showModal() gives a lot for free: the page behind can't be clicked or tabbed to,
// Esc closes it, and focus moves into it. On phones it fills the screen, or slides up from the
// bottom as a sheet. The parent shows it by rendering it, and closes it by not rendering it any more.
export default function Dialog({ title, onClose, children, footer, sheet = false, bare = false, rise = false, board = false, wood = board, tall = false, closeOnBackdrop = false }: Props) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  // Where the press started: a click only counts as outside when it started and ended outside, so
  // selecting text inside and letting go outside doesn't close it
  const pressedOutside = useRef(false)

  // The dialog has no padding and its content fills it, so a press that lands on the <dialog> element
  // itself is on the dimmed backdrop around it
  function outside(event: MouseEvent<HTMLDialogElement>) {
    return event.target === event.currentTarget
  }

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
      aria-labelledby={bare ? undefined : titleId}
      aria-label={bare ? title : undefined}
      // After Esc the browser closes the dialog itself, then tells us here. React also passes on the closing of a dialog
      // opened from this one, which shouldn't close both.
      onClose={(event) => event.target === event.currentTarget && onClose()}
      onPointerDown={closeOnBackdrop ? (event) => (pressedOutside.current = outside(event)) : undefined}
      onClick={closeOnBackdrop ? (event) => pressedOutside.current && outside(event) && onClose() : undefined}
      // open:flex rather than flex: a closed <dialog> has to stay hidden
      className={`m-auto w-full max-w-lg overflow-hidden rounded-2xl p-0 backdrop:bg-slate-950/60 open:flex open:flex-col max-sm:max-w-none sm:max-h-[calc(100dvh-4rem)] ${
        wood ? 'sign-wood sign-frame border-[12px]' : 'border border-slate-200 bg-white text-slate-700 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
      } ${
        sheet
          ? `max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:max-h-[92dvh] max-sm:rounded-b-none max-sm:rounded-t-3xl max-sm:border-b-0 max-sm:pb-[env(safe-area-inset-bottom)] ${wood ? '' : 'max-sm:border-x-0'}`
          : 'max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:rounded-none max-sm:border-0'
      } ${rise ? 'motion-safe:dialog-rise' : ''} ${board ? 'cream font-sans' : ''} ${tall ? 'max-sm:h-[92dvh]' : ''}`}
    >
      {!bare && (
        <div className={`flex items-center gap-3 py-2 pr-2 pl-5 ${wood ? '' : 'border-b border-slate-200 dark:border-slate-800'}`}>
          <h2 id={titleId} className={`min-w-0 flex-1 ${board ? 'line-clamp-2 leading-tight' : 'truncate'} ${wood ? 'font-world text-2xl font-extrabold' : 'text-lg font-semibold text-slate-900 dark:text-white'}`}>
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label={t('dialog.close')} className={wood ? 'flex size-11 shrink-0 items-center justify-center' : rowIconButton}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
      )}
      {/* min-h-0 lets this part shrink and scroll: flex items never shrink below their content otherwise */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer && <div className={`px-5 py-3 ${board ? '' : 'border-t border-slate-200 dark:border-slate-800'}`}>{footer}</div>}
    </dialog>
  )
}

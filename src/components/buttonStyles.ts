// Shared button looks. They're plain class strings, so the same look works on
// both <Link> (pages inside the site) and <a> (files and external sites).
// The outline keyboard users see is set once for the whole site in index.css.

// min-h-11 = 44px tall, a comfortable size to tap on a phone
export const primaryButton = 'inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4.5 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200'

export const secondaryButton = 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4.5 text-sm font-medium text-slate-900 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-slate-700 dark:hover:bg-slate-800'

// Square buttons that only show an icon (theme switch, phone menu)
export const iconButton = 'inline-flex size-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-white'

// The main action on a tracker screen, like Save or Add exercises, in the site's accent colour.
// accent-700 keeps white text readable on it (accent-600 would be too light).
export const accentButton =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-700 px-4.5 text-sm font-semibold text-white transition hover:bg-accent-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-accent-400 dark:text-slate-950 dark:hover:bg-accent-300 accent-fill phone-glow desk-glow'

// Buttons you choose from, like the stats date ranges or the muscle groups: choiceButton
// on all of them, plus choiceChosen on the chosen ones and choiceIdle on the rest
export const choiceButton = 'inline-flex min-h-11 items-center rounded-xl border px-4 text-sm font-medium transition'

export const choiceIdle =
  'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800'

export const choiceChosen = 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'

// The − and + buttons beside a number you step through, like a weight step or the weekly target
export const stepperButton =
  'inline-flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-900 transition hover:bg-slate-200 disabled:pointer-events-none disabled:opacity-30 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700'

// Small icon buttons inside a list or a dialog: move up, move down, remove, close
export const rowIconButton =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'

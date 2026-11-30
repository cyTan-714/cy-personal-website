// Shared button looks. They're plain class strings, so the same look works on
// both <Link> (pages inside the site) and <a> (files and external sites).
// The outline keyboard users see is set once for the whole site in index.css.

// min-h-11 = 44px tall, a comfortable size to tap on a phone
export const primaryButton = 'inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4.5 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200'

export const secondaryButton = 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4.5 text-sm font-medium text-slate-900 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-slate-700 dark:hover:bg-slate-800'

// Square buttons that only show an icon (theme switch, phone menu)
export const iconButton = 'inline-flex size-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-white'

// Shared button looks. They're plain class strings, so the same look works on
// both <Link> (pages inside the site) and <a> (files and external sites).

export const primaryButton =
  'inline-flex items-center rounded-lg bg-slate-900 dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-slate-900 transition hover:bg-slate-700 dark:hover:bg-slate-200'

export const secondaryButton =
  'inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-900 dark:text-white transition hover:border-slate-400 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-900'

// Small square buttons that only show an icon (theme switch, phone menu)
export const iconButton =
  'inline-flex items-center justify-center rounded-lg p-2 text-slate-500 dark:text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'

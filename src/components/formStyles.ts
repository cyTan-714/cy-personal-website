// Shared looks for form fields, so the sign-in and sign-up forms match.
// The keyboard outline comes from the :focus-visible rule in index.css.
export const fieldLabel = 'block text-sm font-medium text-slate-900 dark:text-white'

// A text field on its own, such as a search box
export const fieldInput =
  'block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white'

// A text field under its label, with a little space between them
export const textInput = `mt-1.5 ${fieldInput}`

export const fieldHint = 'mt-1.5 text-sm text-slate-500 dark:text-slate-400'

export const formError = 'text-sm text-red-700 dark:text-red-400'

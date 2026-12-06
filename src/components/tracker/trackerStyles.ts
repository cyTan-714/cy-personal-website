// Looks the logging screens share: the live screen, the exercise list under it and the exercise
// cards of a session added afterwards

const pill = 'rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap'

// "Best 70 kg × 8" beside an exercise's name
export const bestPill = `${pill} border-amber-500/50 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-300`

// "First time", for an exercise you haven't done before
export const firstPill = `${pill} border-slate-300 text-slate-500 dark:border-slate-700 dark:text-slate-400`

// The small PR badge on a set or an exercise that beats your best
export const recordBadge = 'inline-flex h-6 shrink-0 items-center rounded-md bg-amber-400 px-1.5 text-[11px] font-bold text-slate-950'

// Text buttons in the accent colour, like "+ Add a set", and quieter grey ones, like "Remove this set"
export const accentLink =
  'inline-flex min-h-11 items-center text-sm font-semibold text-accent-700 hover:underline dark:text-accent-300'
export const quietLink =
  'inline-flex min-h-11 items-center text-sm font-medium text-slate-500 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-white'

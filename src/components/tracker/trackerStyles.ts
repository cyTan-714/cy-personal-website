// Looks the logging screens share: the live screen, the exercise list under it and the exercise
// cards of a session added afterwards

const pill = 'rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap'

// "Best 70 kg × 8" beside an exercise's name
export const bestPill = `${pill} border-amber-500/50 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-300`

// "First time", for an exercise you haven't done before
export const firstPill = `${pill} border-slate-300 text-slate-500 dark:border-slate-700 dark:text-slate-400`

// The small PR badge on a set or an exercise that beats your best
export const recordBadge = 'inline-flex h-6 shrink-0 items-center rounded-md bg-amber-400 px-1.5 text-[11px] font-bold text-slate-950'

// The big button at the bottom of a logging screen, like Review or Save session
export const bigAccentButton =
  'flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl accent-fill bg-accent-700 px-4 text-base font-semibold text-white transition hover:bg-accent-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-accent-400 dark:text-slate-950 dark:hover:bg-accent-300'

// A white tile with a small label and a big number, like Sends or Lifted (the label is a <dt>)
export const statTile = 'rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900'
export const statLabel = 'text-xs font-medium text-slate-500 dark:text-slate-400'
export const statValue = 'font-display text-[22px] leading-tight font-semibold text-slate-900 tabular-nums dark:text-white'

// Text buttons in the accent colour, like "+ Add a set", and quieter grey ones, like "Remove this set"
export const accentLink =
  'inline-flex min-h-11 items-center text-sm font-semibold text-accent-700 hover:underline dark:text-accent-300'
export const quietLink =
  'inline-flex min-h-11 items-center text-sm font-medium text-slate-500 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-white'

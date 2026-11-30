// A label on the left with its content on the right; on phones they stack.
// Every labelled row uses this one class string, so the Skills and Languages
// rows always line up. Change the column width here and they all follow.
export const labelRow = 'grid gap-2 sm:grid-cols-[11rem_1fr] sm:gap-6'

// The white card ("tile") that boxes and cards use, on the page's soft grey background.
// reveal makes every tile fade in as it scrolls into view (see @utility reveal in index.css).
export const tile =
  'reveal rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'

// A label on the left with its content on the right; on phones they stack.
// Every labelled row uses this one class string, so the Skills and Languages
// rows always line up. Change the column width here and they all follow.
export const labelRow = 'grid gap-2 sm:grid-cols-[11rem_1fr] sm:gap-6'

// The white card ("tile") that boxes and cards use, on the page's soft grey background,
// without any effect. The screens you type into while you train use it as it is.
// phone-slab (index.css) turns it into a slab in the phone look (Parts 92 and 95), and desk-slab into a
// floating clay tile on tracker pages from 640px (Part 96).
export const plainTile = 'rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 phone-slab desk-slab'

// The same card with reveal, which makes it fade in as it scrolls into view (see @utility
// reveal in index.css). Fine for reading; on a screen you type into, a card still fading
// in under your thumb would be harder to read, so those use plainTile.
export const tile = `reveal ${plainTile}`

// The phone's status bar (and Android's title bar in the installed app) takes the colour in index.html's
// theme-color tag. index.html's script sets it before the page is drawn; this keeps it in step when the
// theme changes. The colours are the page background: bg-slate-50 and dark:bg-slate-950 in Layout,
// and on the public pages (data-world on <html>, set by Layout) the top of CY's World's sky. The tracker
// has that sky too in the peach accent, the one without a data-accent (lib/accent.ts).
const LIGHT = '#f8fafc'
const DARK = '#020618'
const WORLD_LIGHT = '#ffd7b5'
const WORLD_DARK = '#16142e'

export function setThemeColor(dark: boolean) {
  const root = document.documentElement
  const world = root.hasAttribute('data-world') || !root.hasAttribute('data-accent')
  const colour = world ? (dark ? WORLD_DARK : WORLD_LIGHT) : dark ? DARK : LIGHT
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour)
}

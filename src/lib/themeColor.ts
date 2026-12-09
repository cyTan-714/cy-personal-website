// The phone's status bar (and Android's title bar in the installed app) takes the colour in index.html's
// theme-color tag. index.html's script sets it before the page is drawn; this keeps it in step when the
// theme changes. The colours are the page background: bg-slate-50 and dark:bg-slate-950 in Layout.
const LIGHT = '#f8fafc'
const DARK = '#020618'

export function setThemeColor(dark: boolean) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? DARK : LIGHT)
}

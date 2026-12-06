// The website's own pages, in the menu's order. The navbar shows them, and so does the tracker's More
// page (on phones the tracker has no menu). `label` is a translation key from src/locales/en.json.
export const siteLinks = [
  { to: '/about', label: 'nav.about' },
  { to: '/projects', label: 'nav.projects' },
  { to: '/tracker', label: 'nav.tracker' },
  { to: '/resume', label: 'nav.resume' },
  { to: '/contact', label: 'nav.contact' },
] as const

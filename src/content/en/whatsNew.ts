import type { Update } from '../types'

// What's new in the tracker, newest first. To announce a feature, add an entry at the top here and its
// Chinese words in ../zh/whatsNew.ts, under the same date. Every member then sees it once on Home, and
// the older ones stay under More > What's new. Leave small fixes out: no entry, no pop-up.
export const whatsNew: Update[] = [
  {
    date: '2026-12-28',
    title: 'Meet your island',
    intro: 'Home is now an island that grows as you train.',
    top: 'island',
    points: [
      { icon: 'grow', title: 'Five places that grow', text: "Gym sessions, climbs, swims and runs each build a place of their own, and all of them build Pip's Home." },
      { icon: 'find', title: 'Hidden places to find', text: 'Try something new, or keep coming back, and one may appear.' },
      { icon: 'before', title: 'Your past sessions count', text: "Everything you've logged so far has already helped build it, and nothing ever shrinks." },
    ],
    button: { label: 'See your island', to: '/dashboard' },
  },
  {
    date: '2026-12-23',
    title: 'More ways to train',
    intro: 'Five new sports, and a quick way to log a day.',
    top: ['badminton', 'swimming', 'muayThai', 'cycling', 'yoga'],
    points: [
      { icon: 'badminton', title: 'Five new sports', text: 'Badminton, swimming, Muay Thai, cycling and yoga, each with its own details.' },
      { icon: 'add', title: 'Add your own', text: "Did something else? Name it once and it's one tap next time." },
      { icon: 'trained', title: 'I trained today', text: 'No time for details? Just say what you did, and it still counts towards your week.' },
    ],
    button: { label: 'Log a session', to: '/dashboard/log' },
  },
]

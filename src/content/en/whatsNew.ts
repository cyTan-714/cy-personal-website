import type { Update } from '../types'

// What's new in the tracker, newest first. To announce a feature, add an entry at the top here and its
// Chinese words in ../zh/whatsNew.ts, under the same date. Every member then sees it once on Home, and
// the older ones stay under More > What's new. Leave small fixes out: no entry, no pop-up.
export const whatsNew: Update[] = [
  {
    date: '2026-12-23',
    title: 'More ways to train',
    intro: 'Five new sports, and a quick way to log a day.',
    icons: ['badminton', 'swimming', 'muayThai', 'cycling', 'yoga'],
    points: [
      { icon: 'badminton', title: 'Five new sports', text: 'Badminton, swimming, Muay Thai, cycling and yoga, each with its own details.' },
      { icon: 'add', title: 'Add your own', text: "Did something else? Name it once and it's one tap next time." },
      { icon: 'trained', title: 'I trained today', text: 'No time for details? Just say what you did, and it still counts towards your week.' },
    ],
    button: { label: 'Log a session', to: '/dashboard/log' },
  },
]

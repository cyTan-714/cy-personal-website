import type { Update } from '../types'

// What's new in the tracker, newest first. To announce a feature, add an entry at the top here and its
// Chinese words in ../zh/whatsNew.ts, under the same date. Every member then sees it once on Home, and
// the older ones stay under More > What's new. Leave small fixes out: no entry, no pop-up.
export const whatsNew: Update[] = [
  {
    date: '2027-01-02',
    title: 'Step inside',
    intro: 'All eight places on the islands now open up.',
    top: 'inside',
    points: [
      { icon: 'visit', title: 'Go in', text: 'Tap a place on an island, such as the pool or the camp. The newest shared session is on the board, and older ones hang on the wall.' },
      { icon: 'build', title: 'Make yours your own', text: 'Inside a place of your own, tap Change this room to pick a wall colour and what stands in it. Choose your places in Build your island.' },
      { icon: 'sparkle', title: 'Tap around', text: 'Play the radio, bounce the beach ball, or open the notes on the easel.' },
    ],
    button: { label: 'Visit an island', to: '/dashboard/feed' },
  },
  {
    date: '2026-12-30',
    title: 'Meet your neighbours',
    intro: 'Community is now a bay full of islands.',
    top: 'neighbours',
    points: [
      { icon: 'visit', title: 'Visit an island', text: 'Tap one to see what that member shares, and give kudos while you are there.' },
      { icon: 'build', title: 'Build your own', text: 'Pick a house and what stands around it. Until you do, it fills itself from the sports you share.' },
      { icon: 'note', title: 'Leave a note', text: 'Members who can see a session can now leave a note on it. You can turn that off for yours in Settings, under Sharing.' },
    ],
    button: { label: 'See the bay', to: '/dashboard/feed' },
  },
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

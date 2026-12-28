import type { Project, Screenshot } from '../types'

// The tracker's screens, made with a demo account: the member, the gym and the sessions are made up
// (Part 143 shot them from the bundled app in a real browser). 'desktop' is a computer-size shot.
const trackerScreens: Record<'home' | 'garden' | 'start' | 'live' | 'workouts' | 'bouldering' | 'import' | 'history' | 'community' | 'saved' | 'desktop', Screenshot> = {
  home: {
    src: '/images/tracker/home',
    title: 'Home',
    caption: 'Home is an island that grows as you train. Swipe from place to place with Pip the penguin, or start your next workout from the card.',
    alt: 'The tracker home screen: Hi, Alex, and Pip the penguin by a campfire in front of a house on the island. The card below says Up next, Leg day, with a Start button.',
  },
  garden: {
    src: '/images/tracker/garden',
    title: 'Pip\'s garden',
    caption: 'Every day you train, something grows: a sprout for a short session, bigger flowers for longer ones. The other tabs have your climbing grades, records and the Community.',
    alt: 'Pip\'s garden, a wooden stall with a year of training drawn as flowers: 166 sessions in the last 12 months.',
  },
  start: {
    src: '/images/tracker/start',
    title: 'Start a session',
    caption: 'Start now or add one you\'ve already done. I trained today saves a day in one tap. Then come your workouts, with the next one marked, places you climb, runs, hikes and other sports.',
    alt: 'The start screen: Now or Done earlier, I trained today, then Leg day marked Up next, Push day and Pull day.',
  },
  live: {
    src: '/images/tracker/live',
    title: 'Live logging',
    caption: 'One set at a time: last time\'s numbers are filled in, − and + change them, and the rest timer starts on Done.',
    alt: 'A gym session on a phone: Romanian deadlift, set 2 of 4 up next at 67.5 kg for 8 reps, with the squat already done and marked PR.',
  },
  workouts: {
    src: '/images/tracker/workouts',
    title: 'Workouts',
    caption: 'Each workout gets a cover showing the muscles it trains. Starters come ready-made, and your own go in any order.',
    alt: 'The workouts screen: Push day, Pull day and Leg day as cards with red muscle covers, each with a start button.',
  },
  bouldering: {
    src: '/images/tracker/bouldering',
    title: 'Bouldering',
    caption: 'Pick a grade, count the attempts and tap Flash or Sent. Every problem lands in the list with its hold colour. This one uses the blue accent.',
    alt: 'A bouldering session on a phone: 6 sends, hardest V4, and the problems logged so far.',
  },
  import: {
    src: '/images/tracker/import',
    title: 'Runs and hikes',
    caption: 'Bring in the GPX file from your watch or app. It\'s read on the phone: the route, distance, time and climb fill in, and only the route is sent.',
    alt: 'Adding a hike from a GPX file: the route drawn as an outline, 7.84 km in 2 h 21 min with 486 m of climb, chosen as a hike.',
  },
  history: {
    src: '/images/tracker/history',
    title: 'History',
    caption: 'Every session, newest first, with who can see it. Runs and hikes show their route, and a PR badge marks the ones that set a record.',
    alt: 'The history screen: gym, bouldering, run and hike sessions by month, with PR badges on the ones that set records.',
  },
  community: {
    src: '/images/tracker/community',
    title: 'Community',
    caption: 'Members\' shared sessions, newest first, with kudos. A run shows its route with the start, the finish and any privacy zones cut out. This one uses the violet accent.',
    alt: 'The Community feed: a member\'s evening run of 5.63 km with its route outline, a new fastest 5K and 4 kudos.',
  },
  saved: {
    src: '/images/tracker/saved',
    title: 'Saved',
    caption: 'New records get a moment of their own. Then see what grew on your island, or share the session to an Instagram Story.',
    alt: 'The saved screen: two new personal records, a squat of 82.5 kg for 5 and a Romanian deadlift of 67.5 kg for 8.',
  },
  desktop: {
    src: '/images/tracker/home-desktop',
    device: 'desktop',
    title: 'On a computer',
    caption: 'On a big screen you see the whole island, with your numbers on wooden signs around it. In dark mode, night falls and the lanterns light up.',
    alt: 'The tracker home on a computer: a floating island with a gym, mountains, a pool, a running track and Pip\'s home, and wooden signs for Up next, This week, Streak, Recent sessions and Body weight.',
  },
}

export const projects: Project[] = [
  {
    slug: 'repossession-platform',
    title: 'Repossession Platform',
    kind: 'work',
    context: 'DCAP Digital · Fintech',
    featured: true,
    cover: { kind: 'flow', steps: ['Pre-repossession', 'RO issuance', 'Repossession', 'Auction'], icons: ['car', 'document', 'truck', 'gavel'] },
    summary:
      'An internal platform that runs the full vehicle repossession process, from pre-repossession to auction or trade-in.',
    overview:
      "An internal platform that runs the full vehicle repossession process for a hire-purchase business, covering every stage from pre-repossession to auction or trade-in. It's made up of two Laravel applications sharing one MySQL database: a management platform (Laravel 8) and a newer monitoring platform (Laravel 12).",
    role: 'Sole developer. I designed and built it from scratch.',
    highlights: {
      heading: 'What I built',
      items: [
        'The database architecture for the whole repossession lifecycle',
        'Business logic and workflows for each stage: pre-repossession, RO issuance, repossession, redemption, auction and trade-in',
        'About 70% of the REST APIs for the companion mobile app, which repossessors use to view information and take operational actions',
      ],
    },
    tech: [
      'Laravel 8 (management)',
      'Laravel 12 (monitoring)',
      'MySQL (shared database)',
      'Pusher',
      'REST APIs',
    ],
    learned:
      'Modelling a multi-stage business process as clear states and transitions, designing APIs for a mobile app used in the field, owning a system end to end, and keeping two separate codebases working safely against one shared database.',
  },
  {
    slug: 'e-invoice-module',
    title: 'e-Invoice Module',
    kind: 'work',
    context: 'DCAP Digital · Fintech',
    cover: { kind: 'flow', steps: ['Interest & revenue', 'Categorised', 'Reports'], icons: ['coins', 'layers', 'chart'] },
    summary: 'A module that categorises interest and other revenue and generates reports.',
    overview: 'A module that categorises interest and other revenue and generates reports.',
    role: 'Sole developer, from scratch, including the complete database design.',
    tech: ['Laravel 8', 'MySQL', 'AWS SQS'],
    learned: 'Designing financial data so reports stay accurate and easy to trace.',
  },
  {
    slug: 'this-website',
    title: 'This website',
    kind: 'personal',
    featured: true,
    cover: {
      kind: 'browser',
      url: 'tancheeyang.com',
      frontend: 'React · Cloudflare',
      backend: 'ASP.NET Core · Render',
    },
    summary: 'My personal site, built to learn modern .NET by shipping something real. It now has member accounts and an exercise tracker.',
    overview:
      'My personal site, built to learn modern .NET by shipping something real. It started as a few pages and has grown into a small app with member accounts, emails and an exercise tracker, all on free plans.',
    highlights: {
      heading: "How it's built",
      items: [
        'A React + TypeScript (Vite) frontend on Cloudflare Workers',
        'An ASP.NET Core (.NET 10) API in Docker on Render',
        'A Postgres database on Neon, used through Entity Framework Core',
        'Accounts with ASP.NET Core Identity and a secure sign-in cookie: email confirmation, sign-ups I approve, and password reset',
        'Emails sent from my own domain through Resend',
        'Visitor stats without cookies, on a private page',
        'The exercise tracker downloads only when it is first opened, so the home page stays light',
        'Run and hike maps from OpenFreeMap through MapLibre: free, no key, and downloaded only on pages that show a route',
        "The tracker installs on a phone's Home Screen as an app, from a web app manifest",
        'Every push to GitHub deploys automatically',
      ],
    },
    tech: [
      'React',
      'TypeScript',
      'Vite',
      'Tailwind CSS',
      'React Router',
      'ASP.NET Core (.NET 10)',
      'ASP.NET Core Identity',
      'Entity Framework Core',
      'PostgreSQL (Neon)',
      'Docker',
      'Cloudflare Workers',
      'Render',
      'Resend',
      'MapLibre GL',
    ],
    learned:
      'Docker multi-stage builds, deploying automatically from GitHub, CORS, build-time vs runtime configuration, database migrations with EF Core, keeping secrets out of the repo, cookie sign-in between the site and its API, one-time links for confirming an email or resetting a password, sending email from a verified domain, splitting the JavaScript download, and free-tier trade-offs like cold starts.',
    links: [
      { label: 'Live site', url: 'https://tancheeyang.com' },
      { label: 'Frontend repo', url: 'https://github.com/cyTan-714/cy-personal-website' },
      { label: 'API repo', url: 'https://github.com/cyTan-714/cy-personal-website-api' },
    ],
    showApiPing: true,
  },
  {
    slug: 'exercise-tracker',
    title: 'Exercise tracker',
    kind: 'personal',
    inProgress: true,
    cover: { kind: 'phones', screens: [trackerScreens.home, trackerScreens.live, trackerScreens.workouts] },
    gallery: {
      title: 'A look inside',
      intro: 'The tracker is for members, so here it is with a demo account. Swipe or use the arrows.',
      screens: [trackerScreens.home, trackerScreens.garden, trackerScreens.start, trackerScreens.live, trackerScreens.workouts, trackerScreens.bouldering, trackerScreens.import, trackerScreens.history, trackerScreens.community, trackerScreens.saved, trackerScreens.desktop],
    },
    summary: 'A tracker for the gym, bouldering, runs and hikes that members log on their phones, choosing who sees each session.',
    overview:
      "I'm at the gym or bouldering most weeks, and I run and hike too, so I built a tracker I'd actually use every day. It started as my own log and now has member accounts: each member gets their own tracker on their phone, picks who can see each session, and sees what other members share in a Community feed. Runs and hikes come in from a watch's GPX file and show on a map, with privacy zones that hide where you start and finish. You don't need an account to see the sessions I share on my public Tracker page.",
    highlights: {
      heading: 'What it does',
      items: [
        "Gym logging one set at a time: − and + for weight and reps, a rest timer, and last time's numbers filled in",
        'Workouts to start from, built from 80 exercises or your own, in an order you can change by dragging',
        'Bouldering sessions with grades (BUMP dots, V-scale or Font) and attempts, and a public page for each climbing gym with ratings and reviews',
        'Runs and hikes from a GPX file (Zepp, Strava, AllTrails) or typed in by hand: the route on a map, an elevation profile and each kilometre\'s time',
        'Privacy zones: other people see a gap where your routes pass places like home, and the first and last 200 m are hidden',
        'Personal records (lifts, the fastest 1K, 5K and 10K, the longest run and hike), a weekly target and streak, a year of activity, a grade pyramid, and body weight with a goal',
        'Four sharing levels for each session (only me, members, public summary or public) and a picture of a session to post to Stories',
        'A Community feed of members\' shared sessions with kudos, a page for each member, and a picture or photo of their choice',
        "Installs on a phone's Home Screen like an app, with nothing to download from a store",
        "A session in progress stays on the phone until the server has saved it, so a weak signal doesn't lose a set",
        'Member accounts: sign-up with email confirmation, approved by me, and password reset',
      ],
    },
    tech: [
      'ASP.NET Core (.NET 10)',
      'ASP.NET Core Identity',
      'Entity Framework Core',
      'PostgreSQL (Neon)',
      'React',
      'TypeScript',
      'Tailwind CSS',
      'MapLibre GL',
    ],
    learned:
      "Designing for phones first, keeping a session safe on the device until the server answers, modelling who can see what at four levels and enforcing it in the API, accounts with email confirmation and approval, dragging to reorder with pointer events and no library, loading the tracker's code only when someone opens it, reading GPX files in the browser, and hiding the start and end of a route without giving away where it was.",
    links: [
      { label: 'Public tracker page', url: '/tracker' },
      { label: 'Frontend repo', url: 'https://github.com/cyTan-714/cy-personal-website' },
      { label: 'API repo', url: 'https://github.com/cyTan-714/cy-personal-website-api' },
    ],
  },
]

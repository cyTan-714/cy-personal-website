import type { Project } from '../types'

export const projects: Project[] = [
  {
    slug: 'repossession-platform',
    title: 'Repossession Platform',
    kind: 'work',
    context: 'DCAP Digital · Fintech',
    featured: true,
    cover: { kind: 'flow', steps: ['Pre-repossession', 'RO issuance', 'Repossession', 'Auction'] },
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
    cover: { kind: 'flow', steps: ['Interest & revenue', 'Categorised', 'Reports'] },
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
    cover: { kind: 'tags', items: ['Gym', 'Bouldering', 'Sharing', 'Members'] },
    summary: 'A gym and bouldering tracker that members log on their phones, choosing who sees each session.',
    overview:
      "I'm at the gym or bouldering most weeks, so I built a tracker I'd actually use every day. It started as my own log and now has member accounts: each member gets their own tracker on their phone and picks who can see each session. You don't need an account to see the sessions I share on my public Tracker page. Next come a feed of members' sessions and profile pages, then runs and hikes with maps and privacy zones.",
    highlights: {
      heading: 'What it does',
      items: [
        "Gym logging one set at a time: − and + for weight and reps, a rest timer, and last time's numbers filled in",
        'Workouts to start from, built from 80 exercises or your own, in an order you can change by dragging',
        'Bouldering sessions with grades (BUMP dots, V-scale or Font) and attempts, and a public page for each climbing gym with ratings and reviews',
        'Personal records, a weekly target and streak, a year of activity, a grade pyramid, and body weight with a goal',
        'Four sharing levels for each session (only me, members, public summary or public) and a picture of a session to post to Stories',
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
    ],
    learned:
      "Designing for phones first, keeping a session safe on the device until the server answers, modelling who can see what at four levels and enforcing it in the API, accounts with email confirmation and approval, dragging to reorder with pointer events and no library, and loading the tracker's code only when someone opens it.",
    links: [
      { label: 'Public tracker page', url: '/tracker' },
      { label: 'Frontend repo', url: 'https://github.com/cyTan-714/cy-personal-website' },
      { label: 'API repo', url: 'https://github.com/cyTan-714/cy-personal-website-api' },
    ],
  },
]

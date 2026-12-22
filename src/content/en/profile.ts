import type { Profile } from '../types'

export const profile: Profile = {
  name: 'Tan Chee Yang',
  initials: 'CY',
  photo: '/images/my_photo_1.jpg',
  headline: {
    title: 'Software Engineer',
    focus: 'PHP/Laravel & .NET',
  },
  intro:
    "I build backend systems, REST APIs and production web applications. For three years I've delivered Laravel systems in fintech and enterprise, from database design to production support. Now I'm building with .NET too.",
  world: {
    shortName: 'Chee Yang',
    lede: 'I build backend systems and APIs with Laravel and .NET. Away from the keyboard, I lift, climb, run and hike.',
    tags: ['Laravel', '.NET', 'React', 'PostgreSQL', 'Gym', 'Bouldering'],
    looking: ['Software engineer roles with PHP/Laravel or .NET', 'Kuala Lumpur or Petaling Jaya', 'Onsite or hybrid', 'Available immediately'],
  },
  location: 'Kuala Lumpur, Malaysia',
  city: 'Kuala Lumpur',
  workPreference: 'Onsite or hybrid in KL or PJ',
  availability: 'Available immediately',
  email: 'tancheeyang12@gmail.com',
  github: 'https://github.com/cyTan-714',
  linkedin: 'https://www.linkedin.com/in/cy-tan-39380236a',
  about: [
    "I'm Chee Yang, a software engineer based in Kuala Lumpur. For the past three years I've built and run production web systems with PHP and Laravel. Most recently I worked in fintech at DCAP Digital, where I grew from Junior to Senior Software Engineer in just over two years.",
    'My work is mostly backend: designing database structures, turning business processes into workflows, building REST APIs and troubleshooting live systems. I built a repossession platform and an e-invoice module from scratch as the sole developer. I work closely with product teams and users to understand what they actually need.',
    "I first used C# and ASP.NET MVC during my internship, and I'm now building with modern .NET. This website runs on a .NET 10 API that I containerised with Docker, and it deploys automatically from GitHub. It now has member accounts and an exercise tracker that anyone can sign up for.",
  ],
  lookingFor:
    "Software engineer roles working with PHP/Laravel or .NET, in Kuala Lumpur or Petaling Jaya, onsite or hybrid. I'm available immediately.",
  skills: {
    production: [
      { label: 'Languages', items: ['PHP', 'JavaScript', 'SQL', 'HTML', 'CSS'] },
      { label: 'Frameworks', items: ['Laravel', 'Tailwind CSS', 'Bootstrap', 'jQuery'] },
      { label: 'Databases', items: ['MySQL', 'PostgreSQL'] },
      {
        label: 'Backend & cloud',
        items: ['REST APIs', 'Queues', 'AWS (SQS, EC2, RDS, S3)', 'Real-time broadcasting with Pusher'],
      },
      {
        label: 'Tools',
        items: ['Bitbucket', 'Sourcetree', 'Postman', 'Jira', 'ClickUp', 'Basic Linux'],
      },
    ],
    building: [
      'C#',
      'ASP.NET Core (.NET 10)',
      'Entity Framework Core',
      'ASP.NET Core Identity',
      'React',
      'TypeScript',
      'Vite',
      'Docker',
      'Cloudflare Workers',
      'Render',
      'Neon',
      'GitHub',
    ],
    shortlist: {
      production: ['PHP', 'Laravel', 'MySQL', 'PostgreSQL', 'REST APIs', 'AWS', 'Pusher'],
      building: ['C#', 'ASP.NET Core', 'EF Core', 'React', 'TypeScript', 'Docker'],
    },
  },
  outsideWork:
    "When I'm not coding, I'm usually running, hiking, at the gym or bouldering. That's why I built my own exercise tracker. It logs my gym and bouldering sessions, runs and hikes, which you can see on my Tracker page.",
  contactIntro:
    "I'm available immediately for software engineer roles working with PHP/Laravel or .NET, onsite or hybrid in Kuala Lumpur or Petaling Jaya.",
  education: {
    degree: 'BSc in Management Mathematics with Computing',
    school: 'Tunku Abdul Rahman University of Management and Technology (TAR UMT)',
    years: '2020 – 2023',
  },
  languages: [
    { name: 'Mandarin', level: 'Fluent', bars: 3 },
    { name: 'English', level: 'Professional working proficiency', bars: 2 },
    { name: 'Bahasa Malaysia', level: 'Intermediate', bars: 2 },
  ],
  meta: {
    title: 'Tan Chee Yang · Software Engineer (PHP/Laravel & .NET)',
    description:
      'Software engineer in Kuala Lumpur with 3 years of PHP/Laravel experience, now building with .NET. Available immediately.',
  },
}

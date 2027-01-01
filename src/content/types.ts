import type { Sport } from '../lib/activities'

// The shape of the page content. Every language folder (en/, later zh/)
// must follow these types, so TypeScript tells you if something is missing.

// url is a full address for another site, or a path like '/tracker' for a page of this one
export type ExternalLink = {
  label: string
  url: string
}

export type SkillGroup = {
  label: string
  items: string[]
}

export type Profile = {
  name: string
  initials: string // shown in the menu bar's logo
  // Shown under the name: "Software Engineer · PHP/Laravel & .NET".
  // Two parts, so the homepage can colour the second part.
  headline: {
    title: string
    focus: string
  }
  intro: string
  // Home's welcome beside the room (CY's World): the name in the orange pill, one line about me, and tags
  world: {
    shortName: string
    lede: string
    tags: string[]
    looking: string[] // About's What I'm looking for, one short point each: role, place, way of working, when
  }
  location: string
  city: string // the short version, for the homepage's "Based in" tile
  workPreference: string // e.g. "Onsite or hybrid in KL or PJ"
  availability: string
  email: string
  github: string
  linkedin: string
  about: string[] // one string per paragraph
  lookingFor: string
  skills: {
    production: SkillGroup[]
    building: string[]
    // A short pick from the two lists above, for the homepage's Stack tile
    shortlist: {
      production: string[]
      building: string[]
    }
  }
  outsideWork: string
  contactIntro: string
  education: {
    degree: string
    school: string
    years: string
  }
  languages: {
    name: string
    level: string
    /** How full About's three-segment level bar is (the level text stays the real answer) */
    bars: 1 | 2 | 3
  }[]
  meta: {
    title: string
    description: string
  }
}

// A screenshot of one of my own projects, a phone screen unless device says 'desktop'. src is the start
// of the file names: '/images/tracker/live' means live-light.webp and live-dark.webp in public/images/tracker.
export type Screenshot = {
  src: string
  device?: 'desktop' // a computer screen (1440 x 900), shown in a browser window instead of a phone
  title: string // a few words, e.g. "Live logging"
  caption: string // one sentence on what the screen shows
  alt: string // what a screen reader says instead of the picture
}

// An abstract picture for the top of a project card. Work projects never show
// screenshots of client systems, so each picture is drawn from a few words instead.
// Only my own projects use 'phones'.
// Icons for a flow's steps on the Projects page (drawn in components/world/FlowIcon.tsx)
export type FlowIconName = 'car' | 'document' | 'truck' | 'gavel' | 'coins' | 'layers' | 'chart'

export type Cover =
  | { kind: 'flow'; steps: string[]; icons?: FlowIconName[] } // stages joined by arrows, the last one highlighted; icons: one per step
  | { kind: 'browser'; url: string; frontend: string; backend: string } // a browser window: frontend to backend
  | { kind: 'tags'; items: string[] } // a few labels
  | { kind: 'phones'; screens: Screenshot[] } // phones fanned out, the first one in front

export type Project = {
  slug: string // used in the URL: /projects/<slug>
  title: string
  kind: 'work' | 'personal'
  context?: string // e.g. company and industry
  inProgress?: boolean
  featured?: boolean // shown on the homepage
  cover?: Cover // the picture at the top of the card
  summary: string // one line for project cards
  overview: string
  role?: string
  highlights?: {
    heading: string
    items: string[]
  }
  tech: string[]
  learned?: string
  links?: ExternalLink[]
  showApiPing?: boolean // shows the "Ping the API" demo on this project's page
  // Screenshots to flip through on the project's page
  gallery?: {
    title: string
    intro: string
    screens: Screenshot[]
  }
}

// One step in a job's career progression, e.g. { title: 'Mid-Level', date: 'Jun 2025' }
export type CareerStep = {
  title: string
  date: string
}

export type Job = {
  title: string
  company: string
  industry?: string
  period: string
  progression?: CareerStep[] // titles held in this job, oldest first
  progressionSummary?: string // one line about the progression, shown on the homepage
  highlights: string[]
}

export type Content = {
  profile: Profile
  projects: Project[]
  experience: Job[]
}

// One "What's new" entry: a feature worth telling members about
export type Update = {
  // The day it goes live, like "2026-12-23". Members who last saw an earlier date get the pop-up, so
  // every entry needs a later date than the one below it.
  date: string
  title: string
  intro: string // one short line under the title
  top: UpdateIcon[] | 'island' | 'neighbours' | 'inside' // what's across the top: up to five icons, or a picture of your island, of the neighbourhood or of the inside of a place
  points: { icon: UpdateIcon; title: string; text: string }[] // up to three
  button: { label: string; to: string } // where to try it
}

// The pictures an entry can use: a sport's own, or one of these. Add more in components/tracker/updateIcons.ts.
export type UpdateIcon = Sport | 'add' | 'trained' | 'sparkle' | 'grow' | 'find' | 'before' | 'visit' | 'build' | 'note'

// The words of an entry in another language. The date, icons and link come from the English one.
export type UpdateWords = {
  title: string
  intro: string
  points: { title: string; text: string }[]
  button: string
}

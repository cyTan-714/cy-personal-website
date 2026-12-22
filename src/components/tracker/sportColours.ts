import type { Sport } from '../../lib/activities'

// Each sport's own colour for its icon's square, beside the gym's, bouldering's, runs' and hikes'
// (SessionTypeIcon)
export const SPORT_COLOURS: Record<Sport, string> = {
  badminton: 'bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300',
  swimming: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300',
  muayThai: 'bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300',
  cycling: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300',
  yoga: 'bg-pink-50 text-pink-700 dark:bg-pink-400/10 dark:text-pink-300',
  other: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

import type { TFunction } from 'i18next'
import i18n from '../i18n'
import type { Sport } from './activities'
import { activityLine } from './activityStats'
import { exerciseName } from './builtInNames'
import { activityIcon } from './sportIcons'
import {
  activityHeadline,
  formatDate,
  formatDistance,
  formatKg,
  formatMetres,
  formatMinutes,
  formatVolume,
  formatWeight,
  formatWeightChange,
  gradeLabel,
  isOnFoot,
  localDay,
  minutesBetween,
  sportRecordValue,
  sportRecords,
  placeName,
  sessionKind,
  sessionTitle,
  type Goal,
  type RoutePiece,
  type SessionDetail,
  type SessionType,
  type WeighIn,
} from './tracker'

// What a share card says, worked out from one of your saved sessions. Every line is text already, so
// drawing it (drawShareCard.ts) is only layout. The card becomes a 1080 x 1920 picture, the size of
// an Instagram Story.
export type ShareCard = {
  type: SessionType
  sport: Sport | null // which one, for another sport: it gives the card its colour
  icon: string | null // another sport's own picture (lib/sportIcons)
  day: string // "Thu, Dec 3, 2026"
  weight: { value: string; change: string | null; onTrack: boolean } | null // "61.4", "+1.6 kg since Sep"
  line: string // "Push day · 52 min · 4.7 t lifted"
  place: string | null // where a bouldering session was: "BUMP Bouldering · Jaya One"
  badges: { text: string; record: boolean }[] // its records (two at most), a climb's hardest send, or a sport's details
  more: string | null // "+1 more PR", when there were more records than badges
  name: string | null // your display name, if your account has one
  link: string // where people can see more of your training
  // A run's or hike's route as others see it (cut by your privacy zones), drawn when there's no photo
  route: RoutePiece[] | null
}

// Who the card is by: the signed-in account
type Author = {
  displayName: string | null
  isOwner: boolean
  handle?: string | null
}

// The most records that get a badge of their own
const MAX_BADGES = 2

// Your weight that day, and how far it has moved since your goal started (when it started before
// that day). onTrack: it moved the way your goal wants, so the card shows it in green.
function describeWeight(t: TFunction, weighIn: WeighIn, goal: Goal | null): ShareCard['weight'] {
  if (!goal || goal.startDate >= weighIn.date) {
    return { value: formatWeight(weighIn.weightKg), change: null, onTrack: false }
  }
  const change = Math.round((weighIn.weightKg - goal.startKg) * 10) / 10
  const sameYear = goal.startDate.slice(0, 4) === weighIn.date.slice(0, 4)
  const since = formatDate(goal.startDate, sameYear ? { month: 'short' } : { month: 'short', year: 'numeric' })
  return {
    value: formatWeight(weighIn.weightKg),
    change: t('tracker.share.card.since', { change: formatWeightChange(change), since }),
    onTrack: (goal.direction === 'gain' && change > 0) || (goal.direction === 'lose' && change < 0),
  }
}

// The card for a session. weighIn is your weigh-in on the session's day, when you want it on the
// card; goal is your body-weight goal, if you have one. host is the site's address, like
// tancheeyang.com. The site's owner links to their tracker page, a member with a handle to their page
// (/u/handle), and anyone else to the site's address. route is the run's or hike's route the way others
// get it (GET /api/sessions/{id}/route/others), never the whole one: the card is for everyone to see.
export function describeShareCard(
  t: TFunction,
  session: SessionDetail,
  weighIn: WeighIn | null,
  goal: Goal | null,
  author: Author,
  host: string,
  route: RoutePiece[] | null = null,
): ShareCard {
  const bouldering = session.type === 'bouldering'
  const onFoot = isOnFoot(session.type)
  const kind = sessionKind(session)
  const system = session.gradeSystem ?? 'bumpDots'

  // The title, the length (when it has one) and the main number: weight lifted, sends, or the distance
  // and climb
  const line = [sessionTitle(session)]
  if (session.endedAt) line.push(formatMinutes(minutesBetween(session.startedAt, session.endedAt)))
  if (onFoot) {
    line.push(formatDistance(session.distanceM ?? 0))
    if (session.elevationGainM) line.push(t('tracker.foot.climbUp', { climb: formatMetres(session.elevationGainM) }))
  } else if (session.type === 'activity') {
    const headline = activityHeadline(session)
    if (headline) line.push(headline)
  } else if (bouldering) line.push(t('tracker.share.card.sends', { count: session.sends }))
  else if (session.volumeKg > 0) line.push(t('tracker.share.card.lifted', { volume: formatVolume(session.volumeKg) }))
  else if (session.type === 'gym') line.push(t('tracker.log.setCount', { count: session.setsDone }))

  let badges: ShareCard['badges'] = []
  let more: string | null = null
  if (onFoot || session.type === 'activity') {
    const records = sportRecords(session)
    badges = records.slice(0, MAX_BADGES).map((record) => ({
      text: t('tracker.share.card.newPr', { name: t(`tracker.foot.records.${record.kind}`), value: sportRecordValue(record.kind, record.value) }),
      record: true,
    }))
    const left = records.length - MAX_BADGES
    if (left > 0) more = t('tracker.share.card.morePrs', { count: left })
    // Another sport's details in words: "Doubles · Hard"
    const words = session.type === 'activity' ? activityLine(t, session) : ''
    if (words) badges.push({ text: words, record: false })
  } else if (bouldering) {
    if (session.climbRecord) {
      badges = [{ text: t('publicTracker.firstGrade', { grade: gradeLabel(t, system, session.climbRecord.grade) }), record: true }]
    } else if (session.hardestSend) {
      badges = [{ text: t('tracker.share.card.hardest', { grade: gradeLabel(t, system, session.hardestSend) }), record: false }]
    }
  } else {
    badges = session.records.slice(0, MAX_BADGES).map((record) => ({
      text: t('tracker.share.card.newPr', {
        name: exerciseName(record.exerciseId, record.name),
        value: t('tracker.dashboard.setValue', { weight: formatKg(record.weightKg), reps: record.reps }),
      }),
      record: true,
    }))
    const left = session.records.length - MAX_BADGES
    if (left > 0) more = t('tracker.share.card.morePrs', { count: left })
  }

  return {
    type: kind,
    sport: kind === 'activity' ? (session.sport ?? 'other') : null,
    icon: kind === 'activity' ? activityIcon(session.sport ?? 'other', session.ownActivity) : null,
    day: new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(
      new Date(session.startedAt),
    ),
    weight: weighIn ? describeWeight(t, weighIn, goal) : null,
    line: line.join(' · '),
    place: bouldering && session.place ? placeName(session.place) : null,
    badges,
    more,
    name: author.displayName?.trim() || null,
    link: author.isOwner ? `${host}/tracker` : author.handle ? `${host}/u/${author.handle}` : host,
    route: onFoot && route && route.length > 0 ? route : null,
  }
}

// Everything on the card in one line, for screen readers (the picture itself can't be read)
export function cardSummary(card: ShareCard) {
  return [
    card.line,
    card.place,
    card.day,
    card.weight && [`${card.weight.value} kg`, card.weight.change].filter(Boolean).join(', '),
    ...card.badges.map((badge) => badge.text),
    card.more,
    card.name,
    card.link,
  ]
    .filter(Boolean)
    .join('. ')
}

// The picture's file name: the session's title and day, like push-day-2026-12-03.png. A title with
// no plain letters or digits in it (Chinese, say) gives session-2026-12-03.png.
export function shareFileName(session: Pick<SessionDetail, 'title' | 'startedAt'>) {
  const slug = session.title
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug || 'session'}-${localDay(new Date(session.startedAt))}.png`
}

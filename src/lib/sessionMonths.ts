import { localDay, type SessionListItem } from './tracker'

// The sessions grouped by the month they were in, where you are, in the order they came: "2026-12"
export function sessionsByMonth(sessions: SessionListItem[]) {
  const months: { key: string; sessions: SessionListItem[] }[] = []
  for (const session of sessions) {
    const key = localDay(new Date(session.startedAt)).slice(0, 7)
    const month = months.at(-1)
    if (month && month.key === key) month.sessions.push(session)
    else months.push({ key, sessions: [session] })
  }
  return months
}

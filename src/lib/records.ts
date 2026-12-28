import type { TFunction } from 'i18next'
import { exerciseName } from './builtInNames'
import { FASTEST_KINDS, formatClock, formatKg, gradeLabel, sportRecordGain, sportRecordValue, type PersonalRecord } from './tracker'

// What a personal record says, wherever it's listed: the tile on tablets (RecordsTile) and Pip's garden on
// computers and phones (GardenBoards)

export function recordKey(record: PersonalRecord) {
  return `${record.sessionId}-${record.type === 'gym' ? record.exerciseId : record.type === 'sport' ? record.kind : 'climb'}`
}

export function recordName(t: TFunction, record: PersonalRecord) {
  if (record.type === 'gym') return exerciseName(record.exerciseId, record.name)
  return record.type === 'sport' ? t(`tracker.foot.records.${record.kind}`) : t('tracker.dashboard.hardestSendRecord')
}

// What it beat by: "+2.5 kg", "+1 rep", "first 7 dots", or "1:00 faster than your best"
export function recordGain(t: TFunction, record: PersonalRecord) {
  if (record.type === 'sport') return sportRecordGain(t, record)
  if (record.type === 'bouldering') {
    return t('tracker.dashboard.firstGrade', { grade: gradeLabel(t, record.gradeSystem, record.grade) })
  }
  const kg = Math.round((record.weightKg - record.previousWeightKg) * 100) / 100
  return kg > 0
    ? t('tracker.dashboard.recordKg', { value: formatKg(kg) })
    : t('tracker.dashboard.recordReps', { count: record.reps - record.previousReps })
}

// The same in few words, for the garden's narrow board: "+1.95 km", "1:00 faster"
export function shortGain(t: TFunction, record: PersonalRecord) {
  if (record.type !== 'sport') return recordGain(t, record)
  const { kind, value, previous } = record
  if (FASTEST_KINDS.includes(kind)) return t('tracker.island.garden.faster', { time: formatClock(previous - value) })
  return `+${sportRecordValue(kind, value - previous)}`
}

export function recordValue(t: TFunction, record: PersonalRecord) {
  if (record.type === 'gym') return t('tracker.dashboard.setValue', { weight: formatKg(record.weightKg), reps: record.reps })
  return record.type === 'sport' ? sportRecordValue(record.kind, record.value) : gradeLabel(t, record.gradeSystem, record.grade)
}

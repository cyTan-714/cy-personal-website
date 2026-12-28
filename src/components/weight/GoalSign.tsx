import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { formatKg, formatWeight, goalProgress, type WeightOverview } from '../../lib/tracker'
import { place, type WeighScene } from '../../lib/weighScene'

// The goal, on the painted sign on the grass. The whole sign is the way to set or change it.
export default function GoalSign({ goal, latest, scene }: Pick<WeightOverview, 'goal' | 'latest'> & { scene: WeighScene }) {
  const { t } = useTranslation()
  const style = place(scene.goal)

  // A goal starts from your latest weigh-in, so there's nothing to set before the first
  if (!latest) {
    return (
      <p className="weigh-goal" style={style}>
        <b>{t('tracker.weight.noGoal')}</b>
        <span>{t('tracker.weight.goalAfterFirst')}</span>
      </p>
    )
  }

  // "2.2 kg to go" or "Reached" for gain and lose; for keep, how far you are from it
  function distance() {
    if (!goal || !latest) return t('tracker.weight.setGoal')
    const { toGo, offBy } = goalProgress(goal, latest.weightKg)
    if (goal.direction !== 'keep') return toGo > 0 ? t('tracker.weight.toGo', { weight: formatWeight(toGo) }) : t('tracker.weight.reached')
    if (offBy === 0) return t('tracker.weight.onIt')
    const weight = formatWeight(Math.abs(offBy))
    return offBy > 0 ? t('tracker.weight.above', { weight }) : t('tracker.weight.below', { weight })
  }

  return (
    <Link to="/dashboard/weight/goal" className="weigh-goal" style={style}>
      <b>{goal ? t(`tracker.weight.goalLine.${goal.direction}`, { weight: formatKg(goal.targetKg) }) : t('tracker.weight.noGoal')}</b>
      <span>{distance()}</span>
      {goal && <span className="sr-only">{t('tracker.weight.changeGoal')}</span>}
    </Link>
  )
}

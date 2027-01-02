import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { ScoreLine } from '../../lib/pendingActivity'

// About how wide some text is, counted in digits: a Chinese character is wider than a digit, a space or a dot narrower
const wide = (text: string, size: number) =>
  [...text].reduce((sum, letter) => sum + (letter > '\u2e80' ? 1.7 : /[\s:.,]/.test(letter) ? 0.45 : 1) * size, 0)

// The park's big scoreboard: the session's result in large numbers, and how long it was under them, as you type. The
// numbers are as big as fits, so --n is about how many digits wide they are; a unit is smaller than a digit.
export default function ScoreBoard({ score }: { score: ScoreLine }) {
  const { t } = useTranslation()
  const width = score.parts.reduce((sum, { value, unit = '' }) => sum + wide(value, 1) + wide(unit, 0.5), 0) + (score.parts.length - 1) * 0.3
  return (
    <div role="group" aria-label={t('tracker.activity.boardLabel')} className="cream park-score" style={{ '--n': Math.max(2, width) } as CSSProperties}>
      <p aria-live="polite">
        {score.parts.map(({ value, unit }) => (
          <span key={unit ?? value}>
            {value}
            {unit && <small> {unit}</small>}{' '}
          </span>
        ))}
      </p>
      {score.line && <p data-hint={!score.known || undefined}>{score.line}</p>}
    </div>
  )
}

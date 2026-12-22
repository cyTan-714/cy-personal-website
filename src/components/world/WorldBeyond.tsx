import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useContent } from '../../content'
import TypeGlyph from '../tracker/TypeGlyph'

const ACTIVITIES = ['gym', 'bouldering', 'run', 'hike'] as const

// Beyond coding (CY's World, Part 113): what I do away from the keyboard, and the way to my training log
export default function WorldBeyond() {
  const { t } = useTranslation()
  const { profile } = useContent()

  return (
    <section aria-labelledby="world-beyond" className="flex flex-col">
      <div>
        <h2 id="world-beyond" className="world-h2">
          {t('world.beyondTitle')}
        </h2>
        <p className="world-ink2 mt-1.5">{t('world.beyondSub')}</p>
      </div>
      <div className="world-card mt-6 flex flex-1 flex-col p-5 sm:p-6">
        <ul className="grid grid-cols-2 gap-2">
          {ACTIVITIES.map((type) => (
            <li key={type} className="world-tag flex items-center gap-2 py-2">
              <span className="world-accent-text">
                <TypeGlyph type={type} size={18} />
              </span>
              {t(`world.${type}`)}
            </li>
          ))}
        </ul>
        <p className="world-ink2 mt-4 leading-relaxed">{profile.outsideWork}</p>
        <Link to="/tracker" className="world-btn mt-5 self-start">
          {t('world.seeTraining')} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  )
}

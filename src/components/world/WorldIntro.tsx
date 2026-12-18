import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useContent } from '../../content'

// The welcome beside the room (CY's World, Part 112): available or not, "Hi, I'm" with the name in an
// orange pill, the role, one line about me, two buttons and a few tags (from 640px)
export default function WorldIntro() {
  const { t } = useTranslation()
  const { profile } = useContent()

  return (
    <div>
      <p className="world-hello">
        <span className="size-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
        {profile.availability}
        <span className="world-muted font-medium">· {profile.city}</span>
      </p>

      <h1 className="world-title mt-5">
        {t('world.hi')}
        <br />
        <span className="world-name">{profile.world.shortName}</span>
      </h1>
      <p className="world-ink mt-5 font-world text-2xl font-bold">
        {profile.headline.title} · <span className="world-accent-text">{profile.headline.focus}</span>
      </p>
      <p className="world-ink2 mt-3 max-w-md text-lg leading-relaxed">{profile.world.lede}</p>

      <div className="mt-7 flex flex-wrap gap-3">
        <Link to="/projects" className="world-btn-main">
          {t('world.explore')} <span aria-hidden="true">→</span>
        </Link>
        <Link to="/resume" className="world-btn">
          {t('world.viewResume')}
        </Link>
      </div>

      <ul className="mt-6 hidden flex-wrap gap-2 sm:flex">
        {profile.world.tags.map((tag) => (
          <li key={tag} className="world-tag">
            {tag}
          </li>
        ))}
      </ul>
    </div>
  )
}

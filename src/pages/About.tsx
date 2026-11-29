import { useTranslation } from 'react-i18next'
import SectionHeading from '../components/SectionHeading'
import SkillGroups from '../components/SkillGroups'
import TagList from '../components/TagList'
import { useContent } from '../content'
import { usePageMeta } from '../hooks/usePageMeta'

export default function About() {
  const { t } = useTranslation()
  const { profile } = useContent()
  usePageMeta({ title: t('nav.about') })

  return (
    <div className="space-y-12">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{t('about.title')}</h1>
        {/* One <p> for each paragraph in profile.about */}
        <div className="mt-6 max-w-2xl space-y-4 leading-relaxed">
          {profile.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section>
        <SectionHeading>{t('about.lookingFor')}</SectionHeading>
        <p className="mt-3 max-w-2xl leading-relaxed">{profile.lookingFor}</p>
      </section>

      <section>
        <SectionHeading>{t('about.skillsProduction')}</SectionHeading>
        <div className="mt-4">
          <SkillGroups groups={profile.skills.production} />
        </div>
      </section>

      <section>
        <SectionHeading>{t('about.skillsBuilding')}</SectionHeading>
        <div className="mt-4">
          <TagList items={profile.skills.building} variant="highlight" />
        </div>
      </section>

      <section>
        <SectionHeading>{t('about.outsideWork')}</SectionHeading>
        <p className="mt-3 max-w-2xl leading-relaxed">{profile.outsideWork}</p>
      </section>
    </div>
  )
}

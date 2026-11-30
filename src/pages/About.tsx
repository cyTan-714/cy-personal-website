import { useTranslation } from 'react-i18next'
import PageHeader from '../components/PageHeader'
import SkillGroups from '../components/SkillGroups'
import TagList from '../components/TagList'
import TileSection from '../components/TileSection'
import { tile } from '../components/layoutStyles'
import { useContent } from '../content'
import { usePageMeta } from '../hooks/usePageMeta'

export default function About() {
  const { t } = useTranslation()
  const { profile } = useContent()
  usePageMeta({ title: t('nav.about') })

  return (
    <div className="space-y-8">
      <PageHeader title={t('about.title')} />

      {/* Large screens (lg), 3 columns:
            | about me: 2 columns, 2 rows     | looking for   |
            |                                 | outside work  |
            | skills: 2 columns               | building with |
          Medium screens (md): 2 columns. Phones: 1 column. */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* One <p> for each paragraph in profile.about */}
        <section className={`${tile} space-y-4 p-6 text-lg leading-relaxed sm:p-8 md:col-span-2 lg:row-span-2`}>
          {profile.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>

        <TileSection title={t('about.lookingFor')}>
          <p className="leading-relaxed">{profile.lookingFor}</p>
        </TileSection>

        <TileSection title={t('about.outsideWork')}>
          <p className="leading-relaxed">{profile.outsideWork}</p>
        </TileSection>

        <TileSection title={t('about.skillsProduction')} className="md:col-span-2">
          <SkillGroups groups={profile.skills.production} />
        </TileSection>

        <TileSection title={t('about.skillsBuilding')} className="md:col-span-2 lg:col-span-1">
          <TagList items={profile.skills.building} variant="highlight" />
        </TileSection>
      </div>
    </div>
  )
}

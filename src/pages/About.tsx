import { Trans, useTranslation } from 'react-i18next'
import AboutCareer from '../components/world/AboutCareer'
import AboutToolbox from '../components/world/AboutToolbox'
import { useContent } from '../content'
import { useIsDark } from '../hooks/useIsDark'
import { usePageMeta } from '../hooks/usePageMeta'

// Pictures for About (CY's World, Part 114), drawn by CY's image generator and cut out
const IMG = '/images/world/about'

// About in CY's World: the story beside Pip's study and what I'm looking for, the career path,
// then skills, the toolbox, life outside work, education and languages.
// From 1024px:  | intro | study  | looking for |
//               | intro | career path          |
//               | skills | toolbox | outside | education + languages |
// Phones and tablets: one column in that reading order.
export default function About() {
  const { t } = useTranslation()
  const { profile } = useContent()
  const dark = useIsDark()
  usePageMeta({ title: t('nav.about') })
  const study = `${IMG}/study-${dark ? 'night' : 'day'}`

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="world-about-top">
        <section className="[grid-area:intro]">
          <p className="world-h2 text-2xl! sm:text-3xl!">{t('world.aboutPage.eyebrow')}</p>
          {/* The title with its orange pill: <pill> in the translation marks where it goes */}
          <h1 className="world-title world-about-title world-pill-first mt-3">
            <Trans i18nKey="world.aboutPage.title" components={{ pill: <span className="world-name" /> }} />
          </h1>
          <div className="world-ink2 mt-6 space-y-4 leading-relaxed sm:text-[1.05rem]">
            {profile.about.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <img
          src={`${study}.webp`}
          srcSet={`${study}-700.webp 700w, ${study}.webp 1344w`}
          sizes="(min-width: 1024px) 34vw, 100vw"
          width={1344}
          height={965}
          alt={t('world.aboutPage.studyLabel')}
          className="world-study mx-auto w-full max-w-xl [grid-area:study] lg:max-w-none"
        />

        <section aria-labelledby="about-looking" className="world-card world-looking relative overflow-hidden p-5 [grid-area:looking] sm:p-6">
          <h2 id="about-looking" className="world-ink flex items-center gap-2.5 font-world text-2xl font-extrabold tracking-tight">
            <TargetIcon />
            {t('about.lookingFor')}
          </h2>
          <ul className="world-inset mt-4 space-y-3.5 p-4">
            {profile.world.looking.map((point, index) => (
              <li key={point} className="world-ink flex items-start gap-3 text-[15px] leading-snug">
                <span className="world-accent-text mt-px shrink-0">
                  <LookingIcon index={index} />
                </span>
                {point}
              </li>
            ))}
          </ul>
          {/* Pip peeking up from the corner, waving */}
          <img src={`${IMG}/pip-peek.webp`} alt="" width={256} height={208} className="world-art pointer-events-none absolute -right-2 -bottom-1 w-28 sm:w-32" />
          <div aria-hidden="true" className="h-16 sm:h-20" />
        </section>

        <div className="self-start [grid-area:career]">
          <AboutCareer />
        </div>
      </div>

      <div className="world-about-bottom">
        <section aria-labelledby="about-skills" className="world-card relative p-5 sm:p-6 [grid-area:skills]">
          <h2 id="about-skills" className="world-h3">
            {t('about.skillsProduction')}
          </h2>
          <dl className="mt-4 space-y-3">
            {profile.skills.production.map((group) => (
              <div key={group.label} className="grid gap-1.5 sm:grid-cols-[7rem_1fr] sm:gap-3">
                <dt className="world-ink pt-1 text-sm font-bold">{group.label}</dt>
                <dd>
                  <ul className="flex flex-wrap gap-1.5">
                    {group.items.map((item) => (
                      <li key={item} className="world-tag">
                        {item}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
          <img src={`${IMG}/gear.webp`} alt="" width={135} height={121} className="world-art pointer-events-none absolute -bottom-5 -left-5 hidden w-20 lg:block" />
        </section>

        <div className="world-about-col world-about-mid">
          <section aria-labelledby="about-outside" className="world-card flex flex-col p-5 sm:p-6 lg:block">
            <h2 id="about-outside" className="world-h3">
              {t('about.outsideWork')}
            </h2>
            {/* Below the text on phones; from 1024px it floats right and the text wraps round it */}
            <img src={`${IMG}/hiking.webp`} alt="" width={377} height={221} className="world-art order-last mx-auto mt-auto w-full max-w-72 pt-4 lg:float-right lg:mt-3 lg:mr-0 lg:mb-1 lg:ml-3 lg:w-36 lg:pt-0 2xl:w-44" />
            <p className="world-ink2 mt-3 leading-relaxed">{profile.outsideWork}</p>
          </section>

          <section aria-labelledby="about-building" className="world-card p-5 sm:p-6">
            <h2 id="about-building" className="world-h3">
              {t('world.aboutPage.building')}
            </h2>
            <AboutToolbox />
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {profile.skills.building.map((item) => (
                <li key={item} className="world-chip-accent">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="world-about-col world-about-side">
          <section aria-labelledby="about-education" className="world-card relative p-5 sm:p-6">
            <h2 id="about-education" className="world-h3">
              {t('world.aboutPage.education')}
            </h2>
            <div className="mt-4 flex items-start gap-3">
              <span className="world-inset grid size-14 shrink-0 place-items-center">
                <img src={`${IMG}/cap.webp`} alt="" width={156} height={106} className="world-art w-11" />
              </span>
              <div className="min-w-0">
                <p className="world-ink text-[15px] leading-snug font-bold">{profile.education.degree}</p>
                <p className="world-ink2 mt-0.5 text-sm">
                  {profile.education.school}, {profile.education.years}
                </p>
              </div>
            </div>
            <img src={`${IMG}/books.webp`} alt="" width={195} height={102} className="world-art pointer-events-none absolute -right-3 -bottom-6 hidden w-24 lg:block" />
          </section>

          <section aria-labelledby="about-languages" className="world-card p-5 sm:p-6">
            <h2 id="about-languages" className="world-h3">
              {t('world.aboutPage.languages')}
            </h2>
            <ul className="mt-4 space-y-3.5">
              {profile.languages.map((language) => (
                <li key={language.name} className="flex items-start gap-2.5">
                  <span className="mt-0.5">
                    <SpeechIcon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <span className="world-ink font-semibold">{language.name}</span>
                      {/* Decoration only: the level text below says the same in words */}
                      <span aria-hidden="true" className="flex shrink-0 gap-1">
                        {[1, 2, 3].map((n) => (
                          <span key={n} className={n <= language.bars ? 'world-seg world-seg-on' : 'world-seg'} />
                        ))}
                      </span>
                    </div>
                    <p className="world-muted mt-0.5 text-sm leading-snug">{language.level}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}

const iconProps = {
  'aria-hidden': true,
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

function TargetIcon() {
  return (
    <svg {...iconProps} width={28} height={28} className="world-accent-icon shrink-0">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  )
}

// code, a map pin, a laptop and a lightning bolt, for the four looking-for points
function LookingIcon({ index }: { index: number }) {
  if (index === 0) return <svg {...iconProps}><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" /></svg>
  if (index === 1)
    return (
      <svg {...iconProps}>
        <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
        <circle cx="12" cy="9.5" r="2.5" />
      </svg>
    )
  if (index === 2) return <svg {...iconProps}><path d="M4 6h16v10H4zM2 19h20" /></svg>
  return <svg {...iconProps}><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></svg>
}

function SpeechIcon() {
  return (
    <svg {...iconProps} width={20} height={20} className="world-muted shrink-0">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
    </svg>
  )
}

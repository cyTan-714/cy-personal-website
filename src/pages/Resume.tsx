import { useTranslation } from 'react-i18next'
import SkillSlot from '../components/world/SkillSlot'
import WorldRibbon, { CardStraps } from '../components/world/WorldRibbon'
import { useContent } from '../content'
import { usePageMeta } from '../hooks/usePageMeta'
import type { Job } from '../content/types'

// Pictures (CY's World): Pip sitting is the Resume's own; the cap, books and plant come from About
const IMG = '/images/world/resume'
const ABOUT = '/images/world/about'

// The Resume as a game character sheet (CY's World, Part 117): me with Pip as my companion, what I'm
// building with "equipped", my skills as an "inventory", and my jobs as a "quest log". No stats or
// levels: everything shown is the real content. Printed, it turns into a plain resume (index.css).
// From 1024px:  | character | quest log           |
//               | equipped  | quest log           |
//               | inventory | education | languages |
// Phones: character, quest log, equipped, inventory, education, languages. Printed: experience first.
export default function Resume() {
  const { t } = useTranslation()
  const { profile, experience } = useContent()
  usePageMeta({ title: t('nav.resume') })

  // The name the PDF is saved under, e.g. "Tan-Chee-Yang-Resume.pdf" instead of "resume.pdf"
  const pdfFileName = `${profile.name.replaceAll(' ', '-')}-Resume.pdf`

  return (
    <div className="world-print-flat space-y-8 sm:space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="world-h2 world-resume-title">{t('resume.title')}</h1>
          <p className="world-ink2 mt-2 font-medium">
            {profile.name} · {profile.headline.title} · {profile.headline.focus}
          </p>
        </div>
        {/* download: the browser saves the file under this name instead of opening it */}
        <a href="/resume.pdf" download={pdfFileName} className="world-btn-main print:hidden">
          <DownloadIcon />
          {t('resume.download')}
        </a>
      </header>

      <div className="world-resume">
        <div className="world-resume-col">
          {/* The character: me, with Pip as my companion */}
          <section aria-label={profile.name} className="world-card relative order-1 flex flex-col items-center gap-2 p-5 pt-7 sm:flex-row sm:gap-6 lg:flex-col lg:gap-2 xl:flex-row xl:gap-6 sm:p-6 sm:pt-8 print:hidden">
            <CardStraps />
            <img
              src={`${IMG}/pip-sitting-320.webp`}
              srcSet={`${IMG}/pip-sitting-320.webp 320w, ${IMG}/pip-sitting-640.webp 640w`}
              sizes="(min-width: 640px) 13rem, 8rem"
              width={320}
              height={258}
              alt=""
              className="world-art w-36 shrink-0 sm:w-52 lg:w-40 xl:w-52"
            />
            <div className="min-w-0 text-center">
              <p className="world-ink font-world text-[1.6rem] leading-tight font-extrabold tracking-tight sm:text-[2.1rem]">
                {profile.name}
              </p>
              <p className="world-resume-class mt-2">{profile.headline.title}</p>
              <p className="world-ink2 mt-2 font-semibold">{profile.headline.focus}</p>
              <p className="world-companion mt-3">{t('world.resumePage.companion')}</p>
            </div>
          </section>

          {/* What I'm building with right now, "equipped" */}
          <section aria-labelledby="resume-equipped" className="world-card relative order-3 p-5 pt-10 sm:px-6 sm:pb-6 print:order-3">
            <WorldRibbon id="resume-equipped" icon="equip" print={t('resume.buildingWith')}>
              {t('world.resumePage.equipped')}
            </WorldRibbon>
            <p className="world-ink2 text-sm font-bold print:hidden">{t('resume.buildingWith')}</p>
            <ul className="world-slots mt-3">
              {profile.skills.building.map((item) => (
                <li key={item} className="flex">
                  <SkillSlot name={item} equipped />
                </li>
              ))}
            </ul>
          </section>

          {/* Skills used in production, as an "inventory" */}
          <section aria-labelledby="resume-inventory" className="world-card relative order-4 p-5 pt-10 sm:px-6 sm:pb-6 print:order-2">
            <WorldRibbon id="resume-inventory" icon="bag" print={t('resume.skills')}>
              {t('world.resumePage.inventory')}
            </WorldRibbon>
            <dl className="world-inventory">
              {profile.skills.production.map((group) => (
                <div key={group.label} className="world-inventory-row">
                  <dt className="world-ink text-sm font-bold">{group.label}</dt>
                  <dd>
                    <ul className="world-inventory-slots">
                      {group.items.map((item) => (
                        <li key={item} className="flex">
                          <SkillSlot name={item} />
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <div className="world-resume-col">
          {/* Jobs, newest first, as a "quest log" */}
          <section aria-labelledby="resume-quest" className="world-card relative order-2 p-3.5 pt-11 sm:px-6 sm:pb-6 print:order-1">
            <WorldRibbon id="resume-quest" icon="quest" print={t('resume.experience')}>
              {t('world.resumePage.quest')}
            </WorldRibbon>
            <ol className="world-quest-path">
              {experience.map((job) => (
                <QuestItem key={`${job.company}-${job.period}`} job={job} />
              ))}
            </ol>
          </section>

          <div className="order-5 grid gap-5 sm:grid-cols-2 print:order-4">
            <section aria-labelledby="resume-education" className="world-card relative overflow-hidden p-5 sm:p-6">
              <h2 id="resume-education" className="world-h3">
                {t('resume.education')}
              </h2>
              <div className="mt-4 flex items-start gap-3">
                <img src={`${ABOUT}/cap.webp`} alt="" width={156} height={106} className="world-art mt-1 w-14 shrink-0 print:hidden" />
                <div>
                  <h3 className="world-ink font-world text-lg leading-snug font-bold">{profile.education.degree}</h3>
                  <p className="world-ink2 mt-1">{profile.education.school}</p>
                  <p className="world-ink2 mt-1 text-sm font-semibold">{profile.education.years}</p>
                </div>
              </div>
              <img src={`${ABOUT}/books.webp`} alt="" width={195} height={103} className="world-art pointer-events-none mt-2 ml-auto block w-24 print:hidden" />
            </section>

            <section aria-labelledby="resume-languages" className="world-card relative overflow-hidden p-5 sm:p-6">
              <h2 id="resume-languages" className="world-h3">
                {t('resume.languages')}
              </h2>
              <dl className="mt-4 space-y-3.5">
                {profile.languages.map((language) => (
                  <div key={language.name}>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="world-ink font-bold">{language.name}</dt>
                      {/* Three small bars, like About. The text under it says the same for screen readers. */}
                      <span aria-hidden="true" className="flex shrink-0 gap-1 print:hidden">
                        {[1, 2, 3].map((bar) => (
                          <span key={bar} className={`world-seg ${bar <= language.bars ? 'world-seg-on' : ''}`} />
                        ))}
                      </span>
                    </div>
                    <dd className="world-ink2 text-sm">{language.level}</dd>
                  </div>
                ))}
              </dl>
              <img src={`${ABOUT}/plant.webp`} alt="" width={167} height={153} className="world-art pointer-events-none mt-1 ml-auto block w-16 print:hidden" />
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}

// One job in the quest log: a flag on the path, then the job's card
function QuestItem({ job }: { job: Job }) {
  const { t } = useTranslation()

  return (
    <li className="relative">
      <FlagIcon />
      <article className="world-quest">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
          <h3 className="world-ink font-world text-xl leading-tight font-extrabold tracking-tight sm:text-[1.35rem]">{job.title}</h3>
          <p className="world-ink2 shrink-0 text-sm font-semibold">{job.period}</p>
        </div>
        <p className="world-ink2 mt-0.5">
          {job.company}
          {job.industry && ` · ${job.industry}`}
        </p>

        {job.progression && (
          <ol aria-label={t('resume.progression')} className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-2">
            {job.progression.map((step, index) => (
              <li key={step.title} className="flex items-center gap-1.5">
                {/* An arrow before every step except the first, like @unless ($loop->first) in Blade */}
                {index > 0 && <span aria-hidden="true" className="world-accent-text text-sm font-bold">→</span>}
                <span className="world-chip">
                  {step.title} <span className="world-muted font-medium">· {step.date}</span>
                </span>
              </li>
            ))}
          </ol>
        )}

        <ul className="world-list world-ink2 mt-3 space-y-1.5 text-[0.94rem] leading-relaxed">
          {job.highlights.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>
      </article>
    </li>
  )
}

function FlagIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="world-quest-flag print:hidden">
      <path d="M8 4v25" stroke="#9a5a2a" strokeWidth="3" strokeLinecap="round" />
      <path d="M9.5 5h15.5l-4 5.5 4 5.5H9.5z" fill="var(--w-accent)" stroke="var(--w-accent-deep)" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
    </svg>
  )
}

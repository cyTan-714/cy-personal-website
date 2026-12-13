import { useTranslation } from 'react-i18next'
import { experience as enExperience } from './en/experience'
import { profile as enProfile } from './en/profile'
import { projects as enProjects } from './en/projects'
import type { Content } from './types'
import { experience as zhExperience } from './zh/experience'
import { profile as zhProfile } from './zh/profile'
import { projects as zhProjects } from './zh/projects'

// Longer page text lives in src/content/<language>/, one folder per language
// with the same three files. The zh/ files take names, links and tech from en/.
const content = {
  en: { profile: enProfile, projects: enProjects, experience: enExperience },
  zh: { profile: zhProfile, projects: zhProjects, experience: zhExperience },
} satisfies Record<string, Content>

type Language = keyof typeof content

// Gives a page the content for the current language (English if missing)
export function useContent(): Content {
  const { i18n } = useTranslation()
  const language = (i18n.language in content ? i18n.language : 'en') as Language
  return content[language]
}

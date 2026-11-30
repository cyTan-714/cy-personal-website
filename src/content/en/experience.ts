import type { Job } from '../types'

export const experience: Job[] = [
  {
    title: 'Senior Software Engineer',
    company: 'DCAP Digital Sdn Bhd',
    industry: 'Fintech',
    period: 'Mar 2024 – Oct 2026',
    progression: [
      { title: 'Junior', date: 'Mar 2024' },
      { title: 'Mid-Level', date: 'Jun 2025' },
      { title: 'Senior', date: 'Apr 2026' },
    ],
    progressionSummary: 'Junior to Senior at DCAP Digital in just over two years',
    highlights: [
      'Developed and maintained a production hire-purchase platform supporting end-to-end loan processes for dealers and financiers.',
      'Built the internal Repossession Platform from scratch as the sole developer, including database architecture, business logic and workflows covering pre-repossession, RO issuance, repossession, redemption, auction and trade-in.',
      'Designed and developed about 70% of the REST APIs for the repossession mobile app, allowing repossessors to view information and perform operational actions.',
      'Built the e-Invoice module from scratch, including the complete database design, to categorise interest and other revenue and generate reports.',
      'Led an urgent financing campaign with three junior developers, contributing to technical design, code reviews and final merges to ensure successful delivery.',
      'Worked with Product/Project teams and end users on requirements, technical solutions, production issues and system enhancements.',
      'Reviewed code, mentored junior developers, and took part in sprint planning and technical decisions.',
    ],
  },
  {
    title: 'Consultant, Solutions Development',
    company: 'Fusionex Innovations Sdn Bhd',
    period: 'Aug 2023 – Mar 2024',
    highlights: [
      'Independently maintained and enhanced a Laravel/Statamic web application for an international non-profit organisation, used to view activities and submit applications.',
      'Worked directly with the client to clarify requirements, troubleshoot issues and deliver enhancements without dedicated BA or QA support.',
    ],
  },
  {
    title: 'Technical Developer Intern',
    company: 'FusionQB Sdn Bhd',
    period: 'Feb – May 2023',
    highlights: [
      'Maintained existing systems built with C#, ASP.NET MVC, MySQL, HTML, CSS, JavaScript and Bootstrap.',
      'Contributed to a new mobile web application for a retail pharmacy chain, working within an existing development team.',
    ],
  },
]

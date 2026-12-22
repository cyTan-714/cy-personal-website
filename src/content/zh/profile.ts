import { profile as en } from '../en/profile'
import type { Profile } from '../types'

// The Chinese text for Home, About, Resume and Contact. Names, links, contact details and most skill
// names are the same in both languages, so they come from the English file (...en) and only the
// words are written here.
export const profile: Profile = {
  ...en,
  headline: {
    title: '软件工程师',
    focus: en.headline.focus,
  },
  intro:
    '我开发后端系统、REST API 和线上 Web 应用。过去三年，我在金融科技和企业项目中交付 Laravel 系统，从数据库设计到上线后的维护都由我负责。现在我也在用 .NET 开发。',
  world: {
    shortName: en.world.shortName,
    lede: '我用 Laravel 和 .NET 开发后端系统和 API。离开键盘后，我举铁、攀岩、跑步和徒步。',
    tags: ['Laravel', '.NET', 'React', 'PostgreSQL', '健身', '抱石'],
    looking: ['使用 PHP/Laravel 或 .NET 的软件工程师职位', '吉隆坡或八打灵再也', '驻场或混合办公', '可立即入职'],
  },
  location: '马来西亚吉隆坡',
  city: '吉隆坡',
  workPreference: '吉隆坡、八打灵再也，驻场或混合办公',
  availability: '可立即入职',
  about: [
    '我是 Chee Yang，一名在吉隆坡工作的软件工程师。过去三年，我用 PHP 和 Laravel 开发并维护线上 Web 系统。最近一份工作在金融科技公司 DCAP Digital，两年多的时间里从初级软件工程师晋升为高级软件工程师。',
    '我的工作以后端为主：设计数据库结构、把业务流程变成工作流、开发 REST API，以及排查线上系统的问题。我作为唯一的开发者，从零搭建了一个车辆收回平台和一个电子发票模块。我会和产品团队、用户紧密合作，弄清楚他们真正需要什么。',
    '我在实习期间第一次接触 C# 和 ASP.NET MVC，现在正在用现代 .NET 开发。这个网站运行在我用 Docker 容器化的 .NET 10 API 上，并从 GitHub 自动部署。它现在有成员账号，以及一个任何人都可以注册使用的训练记录。',
  ],
  lookingFor: '使用 PHP/Laravel 或 .NET 的软件工程师职位，地点在吉隆坡或八打灵再也，驻场或混合办公均可。我可以立即入职。',
  skills: {
    ...en.skills,
    production: [
      { label: '编程语言', items: ['PHP', 'JavaScript', 'SQL', 'HTML', 'CSS'] },
      { label: '框架', items: ['Laravel', 'Tailwind CSS', 'Bootstrap', 'jQuery'] },
      { label: '数据库', items: ['MySQL', 'PostgreSQL'] },
      {
        label: '后端与云',
        items: ['REST API', '队列', 'AWS（SQS、EC2、RDS、S3）', '用 Pusher 实时推送'],
      },
      {
        label: '工具',
        items: ['Bitbucket', 'Sourcetree', 'Postman', 'Jira', 'ClickUp', 'Linux 基础'],
      },
    ],
  },
  outsideWork:
    '不写代码的时候，我通常在跑步、徒步、健身或抱石，所以我做了自己的训练记录。它记录我的健身和抱石训练、跑步和徒步，你可以在我的训练记录页面上看到。',
  contactIntro: '我可以立即入职，寻找使用 PHP/Laravel 或 .NET 的软件工程师职位，在吉隆坡或八打灵再也驻场或混合办公。',
  education: {
    ...en.education,
    school: '拉曼理工大学（TAR UMT）',
  },
  languages: [
    { name: '华语', level: '流利', bars: 3 },
    { name: '英语', level: '专业工作水平', bars: 2 },
    { name: '马来语', level: '中等', bars: 2 },
  ],
  meta: {
    title: 'Tan Chee Yang · 软件工程师（PHP/Laravel 与 .NET）',
    description: '吉隆坡的软件工程师，拥有 3 年 PHP/Laravel 经验，现在也在用 .NET 开发。可立即入职。',
  },
}

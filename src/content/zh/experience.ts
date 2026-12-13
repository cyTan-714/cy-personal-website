import { experience as en } from '../en/experience'
import type { Job } from '../types'

// The Chinese text for each job, in the same order as en/experience.ts. Company names stay as they are.
export const experience: Job[] = [
  {
    ...en[0],
    title: '高级软件工程师',
    industry: '金融科技',
    period: '2024年3月 – 2026年10月',
    progression: [
      { title: '初级', date: '2024年3月' },
      { title: '中级', date: '2025年6月' },
      { title: '高级', date: '2026年4月' },
    ],
    progressionSummary: '在 DCAP Digital 两年多从初级晋升到高级',
    highlights: [
      '开发和维护一个线上分期付款平台，支持经销商和金融机构的完整贷款流程。',
      '作为唯一的开发者，从零搭建内部的车辆收回平台，包括数据库架构、业务逻辑，以及涵盖收回前、发出收回令（RO）、收回、赎回、拍卖和以旧换新的工作流。',
      '设计并开发车辆收回手机应用约 70% 的 REST API，让收车人员查看信息并执行业务操作。',
      '从零开发电子发票（e-Invoice）模块，包括完整的数据库设计，用来分类利息和其他收入并生成报表。',
      '带领三名初级开发者完成一个紧急的融资活动项目，负责技术设计、代码审查和最终合并，确保顺利交付。',
      '与产品和项目团队以及最终用户合作，处理需求、技术方案、线上问题和系统改进。',
      '审查代码、指导初级开发者，并参与冲刺规划和技术决策。',
    ],
  },
  {
    ...en[1],
    title: '解决方案开发顾问',
    period: '2023年8月 – 2024年3月',
    highlights: [
      '独立维护和改进一个国际非营利组织的 Laravel/Statamic 网站，用户在上面查看活动和提交申请。',
      '直接与客户沟通，厘清需求、排查问题并交付改进，没有专职的业务分析或测试人员支持。',
    ],
  },
  {
    ...en[2],
    title: '技术开发实习生',
    period: '2023年2月 – 5月',
    highlights: [
      '维护用 C#、ASP.NET MVC、MySQL、HTML、CSS、JavaScript 和 Bootstrap 构建的现有系统。',
      '在现有开发团队中参与一家连锁药房的新手机网页应用的开发。',
    ],
  },
]

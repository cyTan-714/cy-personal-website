import { projects as en } from '../en/projects'
import type { Project, Screenshot } from '../types'

// The Chinese text for each project. Slugs, covers, tech names and links come from the English
// file (bySlug), so only the words are written here and the two stay in step.
const bySlug = (slug: string) => {
  const project = en.find((item) => item.slug === slug)
  if (!project) throw new Error(`No English project ${slug}`)
  return project
}

// The tracker's screens in Chinese: the same made-up member and sessions, shot with the site in Chinese
// (the bundled app in a real browser, Parts 143, 153, 167 and 171), in public/images/tracker/zh
const trackerScreens: Record<'home' | 'garden' | 'start' | 'live' | 'workouts' | 'bouldering' | 'places' | 'import' | 'history' | 'weight' | 'community' | 'visit' | 'gym' | 'camp' | 'saved' | 'desktop', Screenshot> = {
  home: {
    src: '/images/tracker/zh/home',
    title: '首页',
    caption: '首页是一座会随着训练长大的小岛。左右滑动，跟着企鹅 Pip 逛不同的地方，也可以在卡片上直接开始下一次训练。',
    alt: '训练记录首页：你好，Alex，企鹅 Pip 站在小岛的家门前，旁边是篝火。下方卡片写着下一个是腿日，并有开始按钮。',
  },
  garden: {
    src: '/images/tracker/zh/garden',
    title: 'Pip 的花园',
    caption: '每个训练日都会长出一株植物：练得短是小芽，练得久花就更大。其他标签页有攀岩难度、个人纪录和社区。',
    alt: 'Pip 的花园：一个木头小摊，用花朵画出一年的训练，最近 12 个月共 166 次。',
  },
  start: {
    src: '/images/tracker/zh/start',
    title: '开始训练',
    caption: '现在开始，或者补记之前做的。点“我今天练过了”，一下就能记下这一天。接着是你的训练计划（标出下一个）、攀岩的地方、跑步、徒步和其他运动。',
    alt: '开始页面：现在或之前做的，我今天练过了，然后是标为下一个的腿日、推日和拉日。',
  },
  live: {
    src: '/images/tracker/zh/live',
    title: '实时记录',
    caption: '一次一组：自动填好上次的数字，用 − 和 + 调整，按完成后开始休息计时。',
    alt: '手机上的健身训练：罗马尼亚硬拉，下一组是第 2/4 组，67.5 kg 做 8 次，深蹲已完成并标有 PR。',
  },
  workouts: {
    src: '/images/tracker/zh/workouts',
    title: '训练计划',
    caption: '每个训练计划都是 Pip 健身房架子上的一个壶铃，上面画着所练的肌肉。点播放键就能开始，计划越多，架子越长。',
    alt: '训练计划页面：木屋健身房里的架子上放着彩色壶铃，分别是推日、拉日、腿日、手臂和核心，每个都画着所练的肌肉，并有开始按钮。',
  },
  bouldering: {
    src: '/images/tracker/zh/bouldering',
    title: '抱石',
    caption: '选难度、数尝试次数，再点闪攀或完攀。每条线路都会带着岩点颜色进入列表。这张用的是蓝色主题。',
    alt: '手机上的抱石训练：6 条完攀，最难 V4，以及目前记录的线路。',
  },
  places: {
    src: '/images/tracker/zh/places',
    title: '场馆',
    caption: '成员去的攀岩馆都挂在一面岩壁上：用哪种难度、评分多少、你上次什么时候去。可以搜索、评分，也可以添加还没有的场馆。',
    alt: '场馆页面：一面岩壁，上方是搜索框，下面的木牌写着每个攀岩馆的地区、评分和难度系统。',
  },
  import: {
    src: '/images/tracker/zh/import',
    title: '跑步和徒步',
    caption: '导入手表或应用里的 GPX 文件。文件在手机上读取：路线、距离、时间和爬升自动填好，只有路线会上传。',
    alt: '从 GPX 文件添加徒步：路线轮廓，2 小时 21 分走了 7.84 km，爬升 486 m，选为徒步。',
  },
  history: {
    src: '/images/tracker/zh/history',
    title: '历史',
    caption: '你的训练沿着 Pip 的小路排开，最新的在前，每次都停在小岛上对应的地方。可以按动作、地点、标题或备注搜索，也可以直接跳到某个月。',
    alt: '历史页面：上方是搜索框，下面 Pip 站在 2026 年 12 月的小路上，沿路是健身、抱石、跑步和徒步，创下纪录的标有 PR。',
  },
  weight: {
    src: '/images/tracker/zh/weight',
    title: '体重',
    caption: '在 Pip 的小木屋里称体重：滑到对应的数字再保存。想设目标的话，它会写在木牌上，下面的板子显示最近 12 周。',
    alt: '体重页面：Pip 站在木制体重秤旁，显示 72.8 kg，木牌写着目标是增重到 74 kg，下方是最近 12 周的图表。',
  },
  community: {
    src: '/images/tracker/zh/community',
    title: '社区',
    caption: '一片海湾，每位分享训练的成员都有一座小岛，最近分享的排在前面。下面的告示板是最新的训练，可以直接点赞。',
    alt: '社区页面：夕阳下的海面上有 Mei Ling 和 Sam Lee 的小岛，前面是你自己的小岛，Pip 站在上面，下方的木板上是最新分享的训练。',
  },
  visit: {
    src: '/images/tracker/zh/visit',
    title: '去邻居的岛上看看',
    caption: '点一座小岛，按运动查看岛主分享的训练，还可以点赞或留言。房子和周围放什么，都由成员自己选。',
    alt: 'Mei Ling 的小岛：蓝色屋顶的房子周围有帐篷、泳池、健身房和跑道，Pip 站在前面，下方的木板上是 Mei Ling 分享的训练。',
  },
  gym: {
    src: '/images/tracker/zh/gym',
    title: '走进健身房',
    caption: '点一下岛上的健身房就能进去。最近分享的训练写在板子上，较早的是墙上的杠铃片。墙的颜色和里面放什么，都由成员自己选。',
    alt: 'Mei Ling 的健身房：Pip 举着哑铃，身后的板子上写着腿部训练日、5.2 吨和 3 个赞。蓝色的墙上挂着三片杠铃片，旁边的小柜子上放着奖杯。',
  },
  camp: {
    src: '/images/tracker/zh/camp-desktop',
    device: 'desktop',
    title: '每个地方都能进去',
    caption: '八个地方里面各不相同，比如这个记录徒步的营地。点一点里面的东西，它们会动起来，也可以在画架上留言。',
    alt: '电脑上 Mei Ling 的营地：小岛上一顶敞开的橙色帐篷，Pip 在营火旁看地图。板子上写着武吉加星、6.4 km，墙上的两个指南针是较早的徒步。',
  },
  saved: {
    src: '/images/tracker/zh/saved',
    title: '已保存',
    caption: '新纪录会单独庆祝一下。然后去看看小岛上长出了什么，或者把这次训练发到 Instagram 快拍。',
    alt: '保存页面：两项新的个人纪录，深蹲 82.5 kg 做 5 次，罗马尼亚硬拉 67.5 kg 做 8 次。',
  },
  desktop: {
    src: '/images/tracker/zh/home-desktop',
    device: 'desktop',
    title: '在电脑上',
    caption: '在大屏幕上能看到整座小岛，你的数字写在周围的木牌上。深色模式下，小岛会入夜，灯也会亮起来。',
    alt: '电脑上的训练记录首页：一座漂浮的小岛，有训练场、山峰、泳池、跑道和 Pip 的家，周围的木牌写着下一个、本周、连续周数、最近的训练和体重。',
  },
}

// The English link labels in Chinese; the addresses stay the same
const linkLabels: Record<string, string> = {
  'Live site': '在线网站',
  'Frontend repo': '前端代码库',
  'API repo': 'API 代码库',
  'Public tracker page': '公开训练记录页面',
}
const links = (slug: string) => bySlug(slug).links?.map((link) => ({ ...link, label: linkLabels[link.label] ?? link.label }))

export const projects: Project[] = [
  {
    ...bySlug('repossession-platform'),
    title: '车辆收回平台',
    context: 'DCAP Digital · 金融科技',
    cover: { kind: 'flow', steps: ['收回前', '发出收回令', '收回', '拍卖'], icons: ['car', 'document', 'truck', 'gavel'] },
    summary: '一个内部平台，管理车辆收回的完整流程，从收回前到拍卖或以旧换新。',
    overview:
      '一个内部平台，为分期付款业务管理车辆收回的完整流程，涵盖从收回前到拍卖或以旧换新的每个阶段。它由两个共用同一个 MySQL 数据库的 Laravel 应用组成：管理平台（Laravel 8）和较新的监控平台（Laravel 12）。',
    role: '唯一的开发者，从零设计和搭建。',
    highlights: {
      heading: '我做了什么',
      items: [
        '整个收回生命周期的数据库架构',
        '每个阶段的业务逻辑和工作流：收回前、发出收回令、收回、赎回、拍卖和以旧换新',
        '配套手机应用约 70% 的 REST API，收车人员用它查看信息和执行业务操作',
      ],
    },
    tech: ['Laravel 8（管理）', 'Laravel 12（监控）', 'MySQL（共用数据库）', 'Pusher', 'REST API'],
    learned:
      '把多阶段的业务流程建模成清晰的状态和转换，为外勤使用的手机应用设计 API，端到端负责一个系统，以及让两个独立的代码库安全地共用一个数据库。',
  },
  {
    ...bySlug('e-invoice-module'),
    title: '电子发票模块',
    context: 'DCAP Digital · 金融科技',
    cover: { kind: 'flow', steps: ['利息与收入', '分类', '报表'], icons: ['coins', 'layers', 'chart'] },
    summary: '一个把利息和其他收入分类并生成报表的模块。',
    overview: '一个把利息和其他收入分类并生成报表的模块。',
    role: '唯一的开发者，从零开始，包括完整的数据库设计。',
    learned: '设计财务数据，让报表保持准确、容易追溯。',
  },
  {
    ...bySlug('this-website'),
    title: '这个网站',
    summary: '我的个人网站，为了通过做出真正上线的东西来学习现代 .NET。现在它有成员账号和训练记录。',
    overview:
      '我的个人网站，为了通过做出真正上线的东西来学习现代 .NET。它从几个页面开始，慢慢长成一个小应用，有成员账号、邮件和训练记录，全部跑在免费方案上。',
    highlights: {
      heading: '怎么做的',
      items: [
        'React + TypeScript（Vite）前端，部署在 Cloudflare Workers',
        'ASP.NET Core（.NET 10）API，用 Docker 运行在 Render',
        'Neon 上的 Postgres 数据库，通过 Entity Framework Core 使用',
        '用 ASP.NET Core Identity 和安全的登录 cookie 实现账号：邮箱确认、由我审核的注册，以及重设密码',
        '通过 Resend 从我自己的域名发送邮件',
        '不用 cookie 的访问统计，放在私人页面上',
        '训练记录只在第一次打开时才下载，所以首页保持轻量',
        '跑步和徒步地图来自 OpenFreeMap，通过 MapLibre 显示：免费、不需要密钥，而且只在显示路线的页面才下载',
        '训练记录可以像应用一样安装到手机主屏幕，通过 service worker 离线打开，并用 Web Push 发送通知',
        '提供英文和中文，连邮件和错误提示也有',
        '3D 企鹅 Pip 由一个小小的 WebGL 着色器实时绘制，不用任何 3D 库',
        '每次推送到 GitHub 都会自动部署',
      ],
    },
    learned:
      '多阶段 Docker 构建、从 GitHub 自动部署、CORS、构建时与运行时配置、用 EF Core 做数据库迁移、不把密钥放进代码库、网站和 API 之间的 cookie 登录、确认邮箱和重设密码的一次性链接、从已验证的域名发送邮件、拆分 JavaScript 下载，以及免费方案的取舍，比如冷启动。',
    links: links('this-website'),
  },
  {
    ...bySlug('exercise-tracker'),
    title: '训练记录',
    cover: { kind: 'phones', screens: [trackerScreens.home, trackerScreens.live, trackerScreens.workouts] },
    gallery: {
      title: '看看里面',
      intro: '训练记录是给成员用的，所以这里用一个示范账号展示。滑动或用箭头切换。',
      screens: [trackerScreens.home, trackerScreens.garden, trackerScreens.start, trackerScreens.live, trackerScreens.workouts, trackerScreens.bouldering, trackerScreens.places, trackerScreens.import, trackerScreens.history, trackerScreens.weight, trackerScreens.community, trackerScreens.visit, trackerScreens.gym, trackerScreens.camp, trackerScreens.saved, trackerScreens.desktop],
    },
    summary: '记录健身、抱石、跑步、徒步和其他运动的工具，成员在手机上记录，每次训练都会让自己的小岛长大。',
    overview:
      '我大多数星期都会去健身或抱石，也会跑步和徒步，所以做了一个自己每天真的会用的训练记录。它一开始只是我自己的记录，现在有了成员账号：每位成员在手机上有自己的训练记录和一座会随着训练长大的小岛，为每次训练选择谁能看到，也能去其他成员的小岛，看看他们分享的训练。跑步和徒步可以从手表的 GPX 文件导入并显示在地图上，隐私区域会隐藏你出发和结束的地方。不需要账号，也能在我的公开训练记录页面上看到我分享的训练。',
    highlights: {
      heading: '它能做什么',
      items: [
        '一座随着每次训练长大的小岛：五个会变大的地方、等你发现的隐藏地方，还有企鹅 Pip 带你逛',
        '一次一组地记录健身：用 − 和 + 调整重量和次数，有休息计时，并自动填好上次的数字',
        '可以从训练计划开始，从 80 个动作或你自己的动作中挑选，拖动就能调整顺序',
        '抱石训练记录难度（BUMP 点数、V 级或 Font 级）和尝试次数，每个攀岩馆都有公开页面，附评分和评价',
        '从 GPX 文件（Zepp、Strava、AllTrails）导入或手动输入跑步和徒步：地图上的路线、海拔图和每公里用时',
        '羽毛球、游泳、泰拳、骑行和瑜伽，各有自己的详情，也可以添加自己的活动；没时间填写时，用“我今天练过了”记下这一天',
        '隐私区域：路线经过家这类地方时，别人只会看到一段空白，起点和终点的 200 m 也会隐藏',
        '个人纪录（举重、最快 1K、5K 和 10K、最长的跑步和徒步）、每周目标和连续周数、一整年的活动、难度金字塔，以及带目标的体重记录',
        '历史可以按动作、地点、标题或备注搜索',
        '每周一份教练笔记（可选）：AI 读取上周的数字，不含姓名和地点，写一段简短的笔记和一条建议',
        '每次训练四种分享级别（仅自己、社区、公开摘要或公开），还能把训练做成图片发到快拍',
        '社区是一片满是小岛的海湾：成员可以建造自己的小岛、互相拜访，并在能看到的训练上点赞和留言',
        '岛上的八个地方都可以走进去，从健身房到营地：训练就挂在墙上，墙的颜色和里面的东西由岛主自己选',
        '想要的话，每位成员可以有自己的页面，以及自选的头像或照片',
        '像应用一样安装到手机主屏幕，不用从应用商店下载。没有信号也能打开，收到赞或留言时可以通知你',
        '进行中的训练会留在手机上，直到服务器保存成功，所以信号弱也不会丢失任何一组',
        '成员账号：注册时确认邮箱、由我审核，并可以重设密码',
      ],
    },
    learned:
      '以手机优先来设计、在服务器响应之前把训练安全地保存在设备上、建模四个级别的可见范围并在 API 里强制执行、带邮箱确认和审核的账号、不用任何库、用指针事件实现拖动排序、只在有人打开时才加载训练记录的代码、在浏览器里读取 GPX 文件，以及隐藏路线的起点和终点又不暴露它们在哪里。',
    links: links('exercise-tracker'),
  },
]

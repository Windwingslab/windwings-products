export interface ProductRecord {
  id: string;
  slug: string;
  name: string;
  type: '社群' | '课程' | '虚拟资料' | string;
  price: {
    list: string;
    actual: string;
  };
  summary: string;
  link: string;
  status: string;
  launchDate: string;
  image: string;
  notionUrl: string;
  listed: boolean;
  featured: boolean;
}

export interface ProductsDatabase {
  source: string;
  exportedAt: string;
  currency: string;
  products: ProductRecord[];
}

export interface ProductEditorialDetail {
  slug: string;
  code: string;
  englishLabel: string;
  draftOneLiner: string;
  draftSummaryNote?: string;
  painPoints?: string[];
  solutionIntro?: string;
  solutions?: {
    title: string;
    desc: string;
  }[];
  deliverables?: {
    groupTitle: string;
    items: string[];
  }[];
  bonuses?: string[];
  audiences?: string[];
  deliveryNote?: string;
  pendingDecisions: string[];
  ctaTextDraft: string;
}

/**
 * 严格遵循交接文档《网站文案初稿 v1（2026-10-18）》及 Notion 产品中心事实。
 * 不杜撰任何客户、数据、评价或外部链接；所有待补/待拍板项均原样结构化标注。
 */
export const HERO_HEADLINE_OPTIONS = {
  A: {
    id: 'A' as const,
    label: '方案 A · 直接变现导向',
    title: '会做图，也要会赚钱。',
    subtitle: '给设计师的 AI 工作流和商业系统。少卖时间，多卖资产。',
  },
  B: {
    id: 'B' as const,
    label: '方案 B · 一人公司导向',
    title: '把你的审美，做成一人公司。',
    subtitle: '给设计师的 AI 工作流和商业系统。少卖时间，多卖资产。',
  },
};

export const HERO_CTA_OPTIONS = {
  featured_product: {
    id: 'featured_product' as const,
    label: '加入首屏主推（风人院社群）',
    targetHash: '#/products/fengrenyuan-community',
  },
  flagship_course: {
    id: 'flagship_course' as const,
    label: '探索主推课程（一人 AI 公司）',
    targetHash: '#/products/designer-ai-solo-company',
  },
  ai_image_course: {
    id: 'ai_image_course' as const,
    label: '学习 AI 高级图像课',
    targetHash: '#/products/ai-advanced-image',
  },
};

export const TRUST_SIGNALS = [
  {
    id: 'experience',
    index: '01',
    label: 'INDUSTRY TRACK / 行业深耕',
    value: '10 年视觉设计',
    detail: '曾任 CCTV6 栏目包装、映霸传媒 DOTA2 TI 与 CS:GO Major 赛事主视觉、4DMEDIA 品牌视觉方案。',
    status: 'verified' as const,
  },
  {
    id: 'audience',
    index: '02',
    label: 'AUDIENCE REACH / 自媒体影响',
    value: '30w+ 粉丝 · 3000w+ 曝光',
    detail: '简历记录（2025-08）：30w+ 粉丝、累计曝光 3000w+；自媒体数据管理（2026-09）：抖音 6,500、公众号 1,800。',
    pendingNote: '待鹏哥确认：对外统一使用哪一组数字与平台口径？',
    status: 'pending_confirm' as const,
  },
  {
    id: 'students',
    index: '03',
    label: 'PAID MEMBERS / 付费学员',
    value: '1000+ 付费学员 / 约 650 名风人院学员',
    detail: '简历写「累计付费学员 1000+」；风翮设计实验室知识沉淀（2026-08-25）记录风人院「约 650 名学员」。',
    pendingNote: '待鹏哥确认：对外展示采用「累计付费学员 1000+」还是「约 650 名学员」？',
    status: 'pending_confirm' as const,
  },
  {
    id: 'brands',
    index: '04',
    label: 'PROJECT EXPERIENCE / 经历覆盖',
    value: '网易游戏 · 腾讯视频 · B 站 · 雅诗兰黛 · 五菱汽车',
    detail: '上述为前东家时期参与项目经验；2023 年创立风翮设计实验室后主业聚焦演唱会与现场视觉。',
    pendingNote: '待鹏哥确认：前东家项目是否使用「曾服务/参与项目」表述？演唱会客户能否公开署名？',
    status: 'pending_confirm' as const,
  },
];

export const PRODUCT_EDITORIAL_MAP: Record<string, ProductEditorialDetail> = {
  'fengrenyuan-community': {
    slug: 'fengrenyuan-community',
    code: 'PRD-01 // COMMUNITY',
    englishLabel: 'FENGRENYUAN DESIGNER AI COMMUNITY',
    draftOneLiner: '风哥主理的设计师 AI 工作流与商业实战交流社群。',
    draftSummaryNote:
      '【文案初稿 v1 待补】products.json 中 listed: true, featured: true，上线日期 2025-08-27，定价 ¥199 / 实际 ¥184。',
    painPoints: [
      '独自摸索 AI 工具与商业变现，缺乏持续更新的一手实战反馈。',
      '工具迭代太快，需要经过商业现场验证的工作流与同行交流圈。',
    ],
    solutionIntro: '围绕设计师 AI 提效与一人公司进化，持续沉淀风翮一线方法论：',
    solutions: [
      {
        title: '01 · 实战方法同步',
        desc: '同步风翮在 AI 视觉生产、提示词架构与内容获客中的实战经验。',
      },
      {
        title: '02 · 同行交流与答疑',
        desc: '汇聚约 650+ 名关注 AI 与商业化的视觉创作者（口径待最终拍板）。',
      },
    ],
    audiences: [
      '希望紧跟 AI 视觉工作流演进的视觉设计师与创作者',
      '想和同行一起探索设计资产化与副业变现的实践者',
    ],
    pendingDecisions: [
      '【待确认】知识沉淀（2026-08）记录「未跑通，后续不作为赚钱路径」；自媒体引流图写 ¥399，Notion 产品中心为 ¥199 / ¥184。需确认是否继续作为首屏 Featured 主推？',
      '【待补】products.json 中 summary（简介）、link（购买链接）、image（主图）、status（状态）目前为 TODO。',
    ],
    ctaTextDraft: '加入风人院社群 ¥184',
  },

  'designer-ai-solo-company': {
    slug: 'designer-ai-solo-company',
    code: 'PRD-02 // FLAGSHIP CAMP',
    englishLabel: '30-DAY AI SOLO COMPANY SYSTEM FOR DESIGNERS',
    draftOneLiner: '30 天，从接单设计师变成一人公司操盘手。别做随时能被换掉的美工，做自己生意的导演。',
    painPoints: [
      '每天画图剪片，还是穷忙。',
      '想做副业，没时间，也不懂运营。',
      '发了内容没人看，有产品也卖不出去。',
      '有人来问价了，不敢报，或者一报价人就没了。',
    ],
    solutionIntro: '30 天，四步走——从定位、造物、公演到票房的完整商业闭环：',
    solutions: [
      {
        title: '第 1 周 · 觉醒（定位）',
        desc: '用《12 周工作法》和黄金圈法则，找到你的高溢价细分领域。',
      },
      {
        title: '第 2 周 · 造物（把技能做成产品）',
        desc: '搭 Midjourney / ComfyUI 工作流，把审美变成可量产的 SOP。',
      },
      {
        title: '第 3 周 · 公演（做内容拿流量）',
        desc: '用倒三角选题库找精准客户，用电影感封面让人停下来。',
      },
      {
        title: '第 4 周 · 票房（私域成交）',
        desc: '用信任漏斗和顾问式销售，敢报价，也能成交。',
      },
    ],
    deliverables: [
      {
        groupTitle: '核心交付成果（30 天实战产出）',
        items: [
          '一份《个人商业定位白皮书》：我是谁、卖什么、卖给谁、凭什么贵。',
          '你的第 1 款上架数字产品（9.9 元的预设包也算）。',
          '3 条高转化内容：流量型、信任型、成交型各一条。',
          '一套《私域自动成交 SOP》：话术、报价单、服务流程。',
        ],
      },
    ],
    bonuses: [
      '赠品 A · 电影感光影 Midjourney 提示词库（JSON 版）',
      '赠品 B · Notion 一人公司管理系统（含 12 周工作法模板）',
      '赠品 C · 全网爆款视觉选题库（100 个）',
    ],
    audiences: [
      '会做图、但还没靠它赚到钱的设计师。',
      '想从「卖时间」换成「卖资产」的人。',
    ],
    deliveryNote: '【待补：上课形式（录播/直播/陪跑）、开营时间、名额限制】',
    pendingDecisions: [
      '【待确认：价格与班型】产品中心写 ¥3,999（定价与实际价同为 3999，不显示划线）；同一页另有「90 天 1v1 AI 加速计划 3,800 美元（每月限 3 人）」。网站卖 30 天课、1v1，还是两者皆放？',
      '【待确认：成熟度】笔记写「MVP 内测」，需确认现在是否已成熟到正式上架。',
      '【待确认：按钮文案】使用「立即报名」还是「申请加入」？',
      '【待补】购买/申请链接、主图、至少 2 条真实学员评价、开营日期。',
    ],
    ctaTextDraft: '申请加入 ¥3,999',
  },

  'ai-advanced-image': {
    slug: 'ai-advanced-image',
    code: 'PRD-03 // CORE ENGINE',
    englishLabel: 'ADVANCED AI VISUAL PRODUCTION SYSTEM',
    draftOneLiner: 'AI 出图从碰运气变成可复用的系统。从「会用 AI」到「能交付、能变现」。',
    painPoints: [
      '结果随机，时好时坏。',
      '提示词一会儿灵一会儿不灵。',
      '一张图反复重生成好几遍。',
      '一个人做得出好图，就是放不大。',
      '客户要的不是一张图，而是 50 张里角色一致、跨平台统一的视觉。',
    ],
    solutionIntro: '不只教写提示词，教一套能稳定出结果的 AI 视觉生产系统：',
    solutions: [
      {
        title: '01 · Alpha 提示词系统',
        desc: '建立你自己的「视觉 DNA」，告别玄学抽卡。',
      },
      {
        title: '02 · 提示词工厂',
        desc: '用 ChatGPT / Claude 批量生成生产级提示词。',
      },
      {
        title: '03 · 角色一致性',
        desc: '上百张图里，角色始终是同一个人，满足商业连贯交付。',
      },
      {
        title: '04 · 规模化生产与质检',
        desc: '量大，质量不掉，把个人审美转化为稳定产线。',
      },
      {
        title: '05 · 商业闭环 SOP',
        desc: '从接单沟通、风格锁定一路到商业交付。',
      },
    ],
    deliverables: [
      {
        groupTitle: '模块 1–7「核心引擎」',
        items: [
          '视觉语言基础',
          'Alpha 提示词架构',
          '提示词工厂（ChatGPT / Claude 批量流）',
          '商业风格框架',
          '规模化生产与质检',
          '面向未来的工作流演进',
          '生产级提示词模板库',
        ],
      },
      {
        groupTitle: '模块 8–13「工作室扩展包」',
        items: [
          'ChatGPT → Midjourney 流水线',
          '图生视频工作流（Runway / Pika 等）',
          '视觉语言工程',
          'AI 商业加速器',
          '角色一致性流水线',
          '战略视觉指导 + 客户获取模板',
        ],
      },
    ],
    bonuses: [
      '现成能用的生产模板、框架和客户获取模板',
      '终身访问，后续更新免费（以文字文档为主，关键流程配视频讲解）',
    ],
    audiences: [
      '想从 AI 爱好者变成 AI 视觉服务提供者的设计师',
      '想用 AI 提效、提品质的创作者',
      '准备搭个人 AI 视觉工作室的自由职业者',
      '需要 AI 视觉能力的品牌 / 电商从业者',
    ],
    deliveryNote: '【待补：交付方式和平台，例如 Notion / 小鹅通 / 网盘；购买后多久开通】',
    pendingDecisions: [
      '【待确认：价格口径】Notion 产品中心写原价 ¥698 / 现价 ¥399；销售文案草稿曾写「售价 999 美元、总价值 2498 美元」。当前严格按 Notion 产品中心 ¥698 / ¥399 渲染。',
      '【待确认：退款规则】草稿写「所有销售为最终销售，不退款」，网站上是否展示？',
      '【待补】购买链接、主图、上线日期、至少 2 条真实学员评价（昵称 + 一句话 + 截图授权）。',
    ],
    ctaTextDraft: '立即加入 ¥399',
  },

  'mindset-awakening': {
    slug: 'mindset-awakening',
    code: 'PRD-04 // MINDSET',
    englishLabel: 'DESIGNER COGNITIVE & BUSINESS AWAKENING',
    draftOneLiner: '打破纯执行思维，建立设计师的产品化与商业杠杆认知。（详情文案待补）',
    draftSummaryNote:
      '【文案初稿 v1 待补】该产品在 products.json 中为 listed: true（已上架），原价 ¥698 / 实际 ¥399，具体课程大纲与详情页文案待从 Notion 补充。',
    audiences: ['希望突破单纯卖时间瓶颈、重塑商业认知的视觉创作者与自由设计师'],
    pendingDecisions: [
      '【待补】Notion 产品页正文目前为空：需补充「卖给谁、解决什么痛点、核心模块是什么」。',
      '【待补】products.json 中 summary、link、status、launchDate、image 字段均为 TODO。',
    ],
    ctaTextDraft: '立即加入 ¥399',
  },

  'texture-master-pack': {
    slug: 'texture-master-pack',
    code: 'PRD-05 // ASSET PACK',
    englishLabel: 'TEXTURE MASTER DIGITAL ASSET PACK',
    draftOneLiner: '拿去即用的商业级高质感纹理与视觉细节资产包。（暂未上架 listed: false）',
    draftSummaryNote:
      '【候选产品 · 未上架】products.json 中 listed: false，类型：虚拟资料，价格 ¥39.9。',
    audiences: ['需要快速提升画面质感与商业完成度的平面、三维与 AI 视觉设计师'],
    pendingDecisions: [
      '【待确认】是否纳入本次首发上架（将 listed 改为 true）？',
      '【待补】资产包具体内含规格（张数、分辨率、格式、授权范围）、购买发货链接与预览主图。',
    ],
    ctaTextDraft: '购买资料包 ¥39.9',
  },

  'creative-graphics': {
    slug: 'creative-graphics',
    code: 'PRD-06 // GRAPHIC SYSTEM',
    englishLabel: 'CREATIVE GRAPHICS METHODOLOGY COURSE',
    draftOneLiner: '视觉图形创意与风格化表达系统课。（暂未上架 listed: false）',
    draftSummaryNote:
      '【候选产品 · 未上架】products.json 中 listed: false，上线日期 2025-08-27，原价 ¥199 / 实际 ¥169。',
    audiences: ['希望强化图形构成、视觉张力与创意推导方法的设计师'],
    pendingDecisions: [
      '【待确认】是否纳入本次首发上架（将 listed 改为 true）？',
      '【待补】课程详情文案（卖给谁、解决什么、内容模块）、购买链接与主图。',
    ],
    ctaTextDraft: '立即加入 ¥169',
  },
};

export const ABOUT_COPY = {
  greetingOptions: ['季鹏', '风翮', '季风'],
  defaultGreeting: '我是季鹏，也叫风翮。',
  greetingPendingNote: '【待确认：对外署名统一用「季鹏」、「风翮」还是「季风」？】',
  paragraphs: [
    '学动画出身，做了十年视觉。',
    '在 CCTV6 做栏目包装，在映霸传媒做 DOTA2 TI、CS:GO Major 的赛事主视觉，在 4DMEDIA 为网易游戏、腾讯视频、B 站做品牌方案。',
    '2023 年，我开了风翮设计实验室，一边接商业项目，一边做自媒体、做课。现在的主业是演唱会和现场视觉。',
    '这些年我一直在做一件事：把审美做成能复用的系统。有了 AI，这件事快了很多。',
    '这里放的，是我自己在用、验证过的方法和工具。',
  ],
  timeline: [
    {
      period: 'STAGE 01 · BROADCAST & MOTION',
      org: 'CCTV6 电影频道',
      role: '栏目包装与动态视觉设计',
      desc: '动画科班出身，锤炼高标准动态视觉语言与电视包装体系。',
    },
    {
      period: 'STAGE 02 · ESPORTS ARENA',
      org: '映霸传媒 (ImbaTV)',
      role: '国际电竞赛事主视觉',
      desc: '负责 DOTA2 TI、CS:GO Major 等大型赛事主视觉设计与舞台视觉体系。',
    },
    {
      period: 'STAGE 03 · BRAND SOLUTIONS',
      org: '4DMEDIA',
      role: '商业品牌视觉方案',
      desc: '为网易游戏、腾讯视频、B 站等一线内容与消费品牌打造视觉方案。',
    },
    {
      period: '2023 — PRESENT · DESIGN LAB',
      org: '北京风翮文化传媒有限公司（风翮设计实验室 / WINDWINGS）',
      role: '主理人 · 演唱会现场视觉 & AI 商业系统',
      desc: '主业深耕大型演唱会与现场视觉（徐良演唱会、EN 开场影像等），同时探索设计师 AI 工作流与一人公司方法论。',
    },
  ],
  contact: {
    email: 'Jp404685320@gmail.com',
    wechat: 'windwingslab',
    companySite: 'https://windwingslab.github.io/windwings-website/',
  },
};

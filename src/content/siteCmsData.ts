export type AccessTier = 'free' | 'tier199' | 'tier998' | 'tier3999';

export interface ArticlePost {
  id: string;
  category: 'daily_topic' | 'daily_course' | 'awakening_course' | 'daily_prompt';
  issueNumber: string;
  date: string;
  title: string;
  subtitle: string;
  tags: string[];
  accessTier: AccessTier;
  coverGradient: string;
  coverImage?: string;
  promptCode?: string;
  styleRefCode?: string;
  videoUrl?: string;
  readMinutes: number;
  contentBlocks: {
    type: 'paragraph' | 'heading' | 'quote' | 'prompt_box' | 'image' | 'bullet_list';
    text?: string;
    items?: string[];
    code?: string;
    imageUrl?: string;
    caption?: string;
  }[];
}

export interface ToolItem {
  id: string;
  shortTitle: string;
  name: string;
  englishName: string;
  badge: string;
  category: 'AI 效率工具' | 'AE 视觉插件' | '工作台系统';
  summary: string;
  coverImage: string;
  features: string[];
  unlockTier: AccessTier;
  unlockLabel: string;
  directUrl: string;
  isBaseThree: boolean;
}

export interface AssetItem {
  id: string;
  shortTitle: string;
  name: string;
  type: '纹理素材' | '风格码库' | '提示词库' | 'Notion 模板';
  spec: string;
  summary: string;
  coverImage: string;
  priceLabel: string;
  unlockTier: AccessTier;
  previewCode: string;
  directUrl: string;
}

export interface MembershipTier {
  id: 'tier199' | 'tier998' | 'tier3999';
  name: string;
  badge: string;
  price: string;
  period: string;
  tagline: string;
  featured: boolean;
  ctaText: string;
  purchaseUrl: string;
  highlights: string[];
}

export interface LinkButton {
  label: string;
  href: string;
}

export interface SiteContent {
  brand: { name: string; tagline: string };
  home: {
    hero: {
      eyebrow: string;
      title: string;
      subtitle: string;
      chips: { emoji: string; label: string; href: string }[];
      primaryCta: LinkButton;
      secondaryCta: LinkButton;
      gallery: { badge: string; title: string; image: string; sref: string }[];
    };
    pillars: {
      eyebrow: string;
      title: string;
      subtitle: string;
      items: { tag: string; title: string; desc: string; image: string; href: string }[];
    };
    workbench: { title: string; subtitle: string; sliderBefore: string; sliderAfter: string; sliderImage: string };
    daily: { eyebrow: string; title: string; linkLabel: string };
    personas: {
      eyebrow: string;
      title: string;
      subtitle: string;
      items: { title: string; pain: string; outcome: string; path: string; image: string }[];
    };
    pricingTeaser: { eyebrow: string; title: string; subtitle: string; linkLabel: string };
    faq: { title: string; items: { q: string; a: string }[] };
  };
  closing: {
    title: string;
    subtitle: string;
    primaryCta: LinkButton;
    secondaryCta: LinkButton;
    promptText: string;
    promptLink: LinkButton;
  };
  pages: {
    courses: { eyebrow: string; title: string; subtitle: string };
    tools: { eyebrow: string; title: string; subtitle: string };
    solo: { eyebrow: string; title: string; subtitle: string };
    pricing: {
      eyebrow: string;
      title: string;
      subtitle: string;
      comparison: { feature: string; t199: string; t998: string; t3999: string }[];
      faq: { q: string; a: string }[];
    };
  };
  about: {
    eyebrow: string;
    title: string;
    subtitle: string;
    name: string;
    role: string;
    statementTitle: string;
    paragraphs: string[];
    highlights: string[];
    timeline: { period: string; org: string; role: string; desc: string }[];
  };
  footer: { description: string; email: string; wechat: string; copyright: string };
}

export interface SiteCmsDatabase {
  schemaVersion: number;
  updatedAt: string;
  site: SiteContent;
  membershipTiers: MembershipTier[];
  tools: ToolItem[];
  assets: AssetItem[];
  posts: ArticlePost[];
}

const G = (name: string) => `./visuals/gen/${name}.jpg`;

export const DEFAULT_SITE: SiteContent = {
  brand: { name: '风人院', tagline: 'WINDWINGS' },
  home: {
    hero: {
      eyebrow: '个人风人院 · 设计师的 AI 商业系统',
      title: '把审美，做成一人公司',
      subtitle: '用 AI 放大审美，少卖时间，多卖资产',
      chips: [
        { emoji: '📘', label: '体系课程', href: '#/courses' },
        { emoji: '🛠', label: '自研工具', href: '#/tools' },
        { emoji: '🧩', label: '素材资产', href: '#/tools' },
        { emoji: '🔥', label: '每日灵感', href: '#/solo-company' },
      ],
      primaryCta: { label: '免费注册，领今日选题', href: '#/login' },
      secondaryCta: { label: '看会员方案', href: '#/pricing' },
      gallery: [
        { badge: '演唱会开场影像', title: 'EN 开场影像 · 粒子图腾', image: './visuals/en-cover.jpg', sref: '' },
        { badge: '巡演现场视觉', title: '徐良《友情出演》现场视觉', image: './visuals/xuliang-live.jpg', sref: '' },
        { badge: 'AI 生成示意', title: '琉璃焦散 · 商业静物', image: G('course-glass-perfume'), sref: '' },
        { badge: 'AI 生成示意', title: '环形阵列 · AE 空间动效', image: G('tool-ae-orbit'), sref: '' },
      ],
    },
    pillars: {
      eyebrow: '四大核心板块',
      title: '从审美到变现，一站跑通',
      subtitle: '课程、工具、素材、每日灵感，缺一块都跑不通一人公司。',
      items: [
        { tag: '课程体系', title: '觉醒课 × 每日更新课', desc: '底层审美体系 + 每日实操连载', image: './visuals/en-cover.jpg', href: '#/courses' },
        { tag: '产品工具', title: '自研 AI / AE 工具', desc: '199 会员解锁 3 款基础工具', image: G('tool-promptatlas'), href: '#/tools' },
        { tag: '素材资产', title: '纹理包与风格码库', desc: '商业材质肌理与风格码图鉴', image: G('asset-texture'), href: '#/tools' },
        { tag: '每日灵感', title: '每日选题 × 每日微课', desc: '每天一条选题、一组提示词', image: './visuals/xuliang-live.jpg', href: '#/solo-company' },
      ],
    },
    workbench: {
      title: '四个模块，一个工作台',
      subtitle: '切换标签，预览课程、工具、素材和每日灵感。',
      sliderBefore: 'BEFORE · 普通直出',
      sliderAfter: 'AFTER · 风格码 + 纹理包',
      sliderImage: G('course-glass-perfume'),
    },
    daily: { eyebrow: '每日更新', title: '每日选题 × 每日微课', linkLabel: '查看全部课程' },
    personas: {
      eyebrow: '适合谁',
      title: '这四类设计师，最需要它',
      subtitle: '找到你现在的位置，就能找到下一步。',
      items: [
        { title: '陷入低价内卷的设计师', pain: '改稿到深夜，单价却越压越低。', outcome: '建立高溢价审美体系，敢报价', path: '设计思维觉醒课', image: './visuals/en-detail-1.jpg' },
        { title: '出图靠运气的 AI 创作者', pain: '提示词时灵时不灵，做不出整套一致的交付。', outcome: '搭起可复用的 AI 视觉产线', path: '998/年 全课通', image: G('course-alpha-consistency') },
        { title: '有审美没流量的手艺人', pain: '作品不错，却不知道每天该发什么。', outcome: '每日选题 + 高审美封面带来客户', path: '每日灵感 + 199 会员', image: './visuals/xuliang-detail.jpg' },
        { title: '准备做一人公司的操盘手', pain: '一个人精力有限，缺执行监督和合作圈。', outcome: '风哥每日打卡陪跑 + 项目合作', path: '3999/年 合伙人', image: G('asset-notion') },
      ],
    },
    pricingTeaser: {
      eyebrow: '会员方案',
      title: '三档会员，按需选择',
      subtitle: '从解锁工具到全课通，再到风哥陪跑。',
      linkLabel: '查看完整权益对比',
    },
    faq: {
      title: '常见问题',
      items: [
        {
          q: '风人院主要解决什么问题？',
          a: '一句话：用 AI 放大你的审美，把手艺做成可以反复售卖的资产，最终做成一人公司。课程、工具、素材和每日选题，都是围绕这件事设计的。',
        },
        {
          q: '觉醒课和每日更新课有什么区别？',
          a: '《设计思维觉醒课》是体系课，解决“凭什么卖得贵”；《每日更新课》是连载专栏，解决“最新的效果今天怎么做”。',
        },
        {
          q: '三档会员怎么选？',
          a: '想先用工具和每日选题：选 199 元/年。想系统学完所有课：选 998 元/年。想要风哥每天陪跑、项目合作和新品分销权：选 3999 元/年。',
        },
        {
          q: '付款后多久开通？',
          a: '目前付款后把订单号发给风哥微信（windwingslab），人工开通；自动开通会在系统 V1 上线后启用。',
        },
      ],
    },
  },
  closing: {
    title: '让审美，替你赚钱',
    subtitle: '从今天的一条选题、一节微课，或一款工具开始。',
    primaryCta: { label: '免费注册', href: '#/login' },
    secondaryCta: { label: '看会员方案', href: '#/pricing' },
    promptText: '不知道从哪开始？',
    promptLink: { label: '先领今日免费选题 →', href: '#/solo-company' },
  },
  pages: {
    courses: { eyebrow: '课程专区', title: '觉醒课 × 每日更新课', subtitle: '体系课打底，每日课跟进最新玩法。' },
    tools: { eyebrow: '工具与素材', title: '自研工具 × 素材资产', subtitle: '风翮团队自用的工具和素材，点一下就能直达。' },
    solo: { eyebrow: '一人公司', title: '今日热门选题灵感', subtitle: '每天一条选题、一组风格码，拿去就能发。' },
    pricing: {
      eyebrow: '会员方案',
      title: '选择你的增长档位',
      subtitle: '所有档位均为年费，到期可续费。',
      comparison: [
        { feature: '价格', t199: '¥199 / 年', t998: '¥998 / 年', t3999: '¥3,999 / 年' },
        { feature: '3 款基础工具（PromptAtlas / TopicAgent / AE-BeatSync）', t199: '✓', t998: '✓', t3999: '✓' },
        { feature: '每日热点选题资讯', t199: '✓', t998: '✓', t3999: '✓' },
        { feature: '每日高审美提示词与风格码', t199: '✓', t998: '✓', t3999: '✓' },
        { feature: '《设计思维觉醒课》', t199: '部分章节', t998: '✓', t3999: '✓' },
        { feature: '《AI 高级图像课》', t199: '—', t998: '✓', t3999: '✓' },
        { feature: '《每日更新课》全部内容', t199: '部分', t998: '✓', t3999: '✓' },
        { feature: '全部工具插件与素材库', t199: '—', t998: '部分', t3999: '✓' },
        { feature: '高级社群与项目合作机会', t199: '—', t998: '—', t3999: '✓' },
        { feature: '风哥每日打卡陪跑与内部直播', t199: '—', t998: '—', t3999: '✓' },
        { feature: '新产品第一体验、使用权与分销权', t199: '—', t998: '—', t3999: '✓' },
      ],
      faq: [
        { q: '会员是年费吗？', a: '是的，三档都按年计费，到期前会提醒续费。' },
        { q: '可以升级档位吗？', a: '可以，联系风哥微信补差价升级。' },
        { q: '支持退款吗？', a: '退款规则待定，以页面底部《退款说明》为准。' },
      ],
    },
  },
  about: {
    eyebrow: '关于风哥',
    title: '把审美，做成能复用的系统',
    subtitle: '北京风翮文化传媒有限公司主理人 · 风人院发起人',
    name: '季鹏 / 风翮',
    role: '视觉导演 · AI 工作流实践者',
    statementTitle: '我是季鹏，也叫风翮。',
    paragraphs: [
      '学动画出身，做了十年视觉。',
      '在 CCTV6 做栏目包装，在映霸传媒做 DOTA2 TI、CS:GO Major 的赛事主视觉，在 4DMEDIA 为网易游戏、腾讯视频、B 站做品牌方案。',
      '2023 年，我开了风翮设计实验室，一边接商业项目，一边做自媒体、做课。现在的主业是演唱会和现场视觉。',
      '这些年我一直在做一件事：把审美做成能复用的系统。有了 AI，这件事快了很多。',
      '这里放的，是我自己在用、验证过的方法和工具。',
    ],
    highlights: [
      '北京风翮文化传媒有限公司 主理人',
      '演唱会与现场视觉导演',
      '10 年商业视觉经验',
      '风人院发起人',
    ],
    timeline: [
      { period: '阶段一 · 栏目包装', org: 'CCTV6 电影频道', role: '栏目包装与动态视觉', desc: '动画科班出身，打下动态视觉基本功。' },
      { period: '阶段二 · 电竞赛事', org: '映霸传媒', role: '国际电竞赛事主视觉', desc: '负责 DOTA2 TI、CS:GO Major 等赛事主视觉。' },
      { period: '阶段三 · 品牌方案', org: '4DMEDIA', role: '品牌视觉方案', desc: '为网易游戏、腾讯视频、B 站做品牌方案。' },
      { period: '2023 至今 · 创业', org: '风翮设计实验室', role: '主理人', desc: '主业演唱会与现场视觉，同时做 AI 工作流和课程。' },
    ],
  },
  footer: {
    description: '由季鹏（风翮）主理。用 AI 放大审美，把手艺做成一人公司。',
    email: 'Jp404685320@gmail.com',
    wechat: 'windwingslab',
    copyright: '风人院 · WINDWINGS',
  },
};

export const INITIAL_CMS_DB: SiteCmsDatabase = {
  schemaVersion: 4,
  updatedAt: '2026-11-28',
  site: DEFAULT_SITE,
  membershipTiers: [
    {
      id: 'tier199',
      name: '基础创作者会员',
      badge: 'TIER 01',
      price: '199',
      period: '元 / 年',
      tagline: '3 款基础工具 + 每日选题与风格码',
      featured: false,
      ctaText: '开通 199 元会员',
      purchaseUrl: 'TODO',
      highlights: [
        '解锁 3 个基础工具（PromptAtlas / TopicAgent / AE-BeatSync）',
        '加入社群，每日获取热点选题资讯',
        '每天推送高审美提示词及风格码',
        '解锁部分课程权限',
      ],
    },
    {
      id: 'tier998',
      name: '全课通会员',
      badge: 'TIER 02 · 最受欢迎',
      price: '998',
      period: '元 / 年',
      tagline: '风人院所有课程全部打开',
      featured: true,
      ctaText: '开通 998 元/年',
      purchaseUrl: 'TODO',
      highlights: [
        '《设计思维觉醒课》完整课程',
        '《AI 高级图像课》完整课程',
        '风人院所有课程权限全部打开（含每日更新课）',
        '包含 199 档全部权益',
      ],
    },
    {
      id: 'tier3999',
      name: '一人公司合伙人',
      badge: 'TIER 03',
      price: '3999',
      period: '元 / 年',
      tagline: '风哥陪跑 + 项目合作 + 新品分销权',
      featured: false,
      ctaText: '申请 3999 元/年',
      purchaseUrl: 'TODO',
      highlights: [
        '加入专属高级社群，提供项目合作机会',
        '每天风哥专属陪你打卡成长、监督你，定期内部直播交流',
        '解锁网站所有功能',
        '所有新产品的第一体系体验、使用权及分销权',
      ],
    },
  ],
  tools: [
    {
      id: 'prompt-atlas',
      shortTitle: 'PromptAtlas 视觉中枢',
      name: 'PromptAtlas 提示词与风格码中枢',
      englishName: 'PROMPT ATLAS',
      badge: '199 解锁 · 基础 #1',
      category: 'AI 效率工具',
      summary: '在本地管理提示词、风格码和参考图，一键组合你的视觉 DNA。',
      coverImage: G('tool-promptatlas'),
      features: ['管理提示词、风格码与参考图', '一键复制结构化提示词', 'Mac / Windows 双端'],
      unlockTier: 'tier199',
      unlockLabel: '199 元及以上会员',
      directUrl: '#/pricing',
      isBaseThree: true,
    },
    {
      id: 'topic-agent',
      shortTitle: 'TopicAgent 选题助手',
      name: 'TopicAgent 选题验证 Agent',
      englishName: 'TOPIC AGENT',
      badge: '199 解锁 · 基础 #2',
      category: 'AI 效率工具',
      summary: '按倒三角选题法拆解流量型、信任型、成交型选题。',
      coverImage: G('tool-topicagent'),
      features: ['拆解选题结构', '生成封面文案与开头钩子', '对接每日选题灵感库'],
      unlockTier: 'tier199',
      unlockLabel: '199 元及以上会员',
      directUrl: '#/pricing',
      isBaseThree: true,
    },
    {
      id: 'ae-beatsync',
      shortTitle: 'AE-BeatSync 节拍插件',
      name: 'AE-BeatSync 音乐节拍同步插件',
      englishName: 'AE BEATSYNC',
      badge: '199 解锁 · 基础 #3',
      category: 'AE 视觉插件',
      summary: '识别音频鼓点，在 AE 里一键生成卡点标记和关键帧。',
      coverImage: G('tool-beatsync'),
      features: ['自动识别鼓点', '一键生成卡点标记', '内置现场视觉卡点预设'],
      unlockTier: 'tier199',
      unlockLabel: '199 元及以上会员',
      directUrl: '#/pricing',
      isBaseThree: true,
    },
    {
      id: 'deep-dive',
      shortTitle: 'DeepDive 拆解台',
      name: 'DeepDive 视觉深度拆解台',
      englishName: 'DEEP DIVE',
      badge: '高阶工作台',
      category: '工作台系统',
      summary: '把参考作品拆成结构化知识卡片，沉淀你的审美库。',
      coverImage: G('tool-deepdive'),
      features: ['构图 / 光影 / 色彩多维拆解', '与课程知识库联动'],
      unlockTier: 'tier3999',
      unlockLabel: '3999 元/年 会员',
      directUrl: '#/pricing',
      isBaseThree: false,
    },
    {
      id: 'ae-orbit-depth',
      shortTitle: 'AE 空间阵列套装',
      name: 'AE-OrbitArray & DepthShuttle',
      englishName: 'AE ORBIT & DEPTH',
      badge: 'AE 插件套装',
      category: 'AE 视觉插件',
      summary: '在 AE 里快速搭三维环绕阵列和纵深穿梭镜头。',
      coverImage: G('tool-ae-orbit'),
      features: ['三维环形阵列', '纵深穿梭镜头路径', 'ScriptHub 统一管理'],
      unlockTier: 'tier3999',
      unlockLabel: '3999 元/年 会员',
      directUrl: '#/pricing',
      isBaseThree: false,
    },
    {
      id: 'cf-hud-studio',
      shortTitle: 'HUD Studio',
      name: 'HUD Studio 科技界面生成器',
      englishName: 'HUD STUDIO',
      badge: '新品体验',
      category: '工作台系统',
      summary: '参数化生成赛事包装和舞台大屏用的 HUD / FUI 图形。',
      coverImage: G('tool-hud'),
      features: ['参数化调节刻度、雷达与数据流', '3999 会员享体验与分销权'],
      unlockTier: 'tier3999',
      unlockLabel: '3999 元/年 会员',
      directUrl: '#/pricing',
      isBaseThree: false,
    },
  ],
  assets: [
    {
      id: 'texture-master-pack',
      shortTitle: '纹理大师套装',
      name: '纹理大师套装',
      type: '纹理素材',
      spec: '高分辨率纹理合集',
      summary: '金属、胶片颗粒、肌理与暗调纹理合集，快速提升画面质感。',
      coverImage: G('asset-texture'),
      priceLabel: '单买 ¥39.9',
      unlockTier: 'tier998',
      previewCode: 'TEXTURE-MASTER',
      directUrl: '#/pricing',
    },
    {
      id: 'daily-sref-vault',
      shortTitle: '风格码图鉴库',
      name: '高审美风格码图鉴库',
      type: '风格码库',
      spec: '持续更新',
      summary: '按风格整理的 Midjourney 风格码，附对照图。',
      coverImage: G('asset-sref'),
      priceLabel: '199 会员每日推送',
      unlockTier: 'tier199',
      previewCode: '',
      directUrl: '#/pricing',
    },
    {
      id: 'cinematic-prompt-json',
      shortTitle: '光影提示词库',
      name: '电影感光影提示词库',
      type: '提示词库',
      spec: '结构化 JSON',
      summary: '商业海报、舞台概念、品牌主视觉的光影与机位提示词。',
      coverImage: G('asset-prompt-json'),
      priceLabel: '998 / 3999 会员',
      unlockTier: 'tier998',
      previewCode: 'Volumetric amber rim light, 35mm anamorphic',
      directUrl: '#/pricing',
    },
    {
      id: 'solo-company-notion',
      shortTitle: '一人公司 Notion 模板',
      name: '一人公司 Notion 管理系统',
      type: 'Notion 模板',
      spec: '含 12 周工作法模板',
      summary: '商业定位、选题排期到报价单的一站式模板。',
      coverImage: G('asset-notion'),
      priceLabel: '3999 会员专享',
      unlockTier: 'tier3999',
      previewCode: 'NOTION · SOLO-COMPANY-OS',
      directUrl: '#/pricing',
    },
  ],
  posts: [
    {
      id: 'awakening-01',
      category: 'awakening_course',
      issueNumber: 'MODULE 01 · 觉醒篇',
      date: '2026-11-28',
      title: '做了5年图，为何单价破不了千？',
      subtitle: '执行美工和视觉导演，差的是商业认知。',
      tags: ['设计思维觉醒课', '商业溢价'],
      accessTier: 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 100%)',
      coverImage: './visuals/en-cover.jpg',
      readMinutes: 12,
      contentBlocks: [
        { type: 'heading', text: '客户买单的不是工时，是确定的结果' },
        {
          type: 'paragraph',
          text: '很多设计师习惯用“熬了三个通宵、改了八版”来证明价值。但按工时计价，注定陷入低价内卷。当你从“帮客户把字排好看的美工”变成“用视觉帮品牌建立溢价的导演”，报价逻辑才会改变。',
        },
        { type: 'quote', text: '一张图只能卖一次工时；一套验证过的审美系统，可以反复卖。' },
        {
          type: 'bullet_list',
          items: [
            '审美解构：把“高级感”拆成色彩比例、光影反差和字体秩序。',
            'AI 杠杆：用结构化提示词和风格码替代低效手搓。',
            '资产化：把设计过程沉淀成工具、预设、课程和顾问服务。',
          ],
        },
      ],
    },
    {
      id: 'awakening-02',
      category: 'awakening_course',
      issueNumber: 'MODULE 02 · 溢价篇',
      date: '2026-11-28',
      title: '高级感的 70/20/5/5 色彩法则',
      subtitle: '从赛事主视觉和现场视觉里总结的克制用色法。',
      tags: ['设计思维觉醒课', '色彩'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #4A6285 100%)',
      coverImage: './visuals/xuliang-cover.jpg',
      readMinutes: 18,
      contentBlocks: [
        { type: 'heading', text: '为什么很多 AI 出图一看就廉价？' },
        { type: 'paragraph', text: '塑料感、全画面高饱和、没有暗部呼吸空间——能卖出高价的商业视觉，一定是克制的。' },
        {
          type: 'prompt_box',
          text: '暗调编辑感基底示例：',
          code: 'Editorial dark minimalist visual, 70% deep charcoal canvas, 20% warm mid-tone shadow, 5% vibrant orange accent, subtle rim lighting, fine film grain --ar 16:9',
        },
      ],
    },
    {
      id: 'awakening-03',
      category: 'awakening_course',
      issueNumber: 'MODULE 03 · 架构篇',
      date: '2026-11-28',
      title: '结构化提示词与角色一致性',
      subtitle: '从抽卡到稳定产线，建立你的视觉 DNA。',
      tags: ['设计思维觉醒课', '提示词'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #1D1E1F 0%, #54423A 100%)',
      coverImage: G('course-alpha-consistency'),
      readMinutes: 25,
      contentBlocks: [
        { type: 'heading', text: '客户要的不是一张神图，是一整套可控的交付' },
        { type: 'paragraph', text: '本讲拆解从文本模型到出图工具的批量生产流程，保证跨海报、跨分镜的角色与视觉语言统一。' },
      ],
    },
    {
      id: 'awakening-04',
      category: 'awakening_course',
      issueNumber: 'MODULE 04 · 变现篇',
      date: '2026-11-28',
      title: '定位与三档报价法',
      subtitle: '不做被动比价的乙方，用顾问式诊断报价。',
      tags: ['设计思维觉醒课', '报价'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #8FA7C7 100%)',
      coverImage: G('course-pricing'),
      readMinutes: 20,
      contentBlocks: [
        { type: 'heading', text: '三档锚定报价法' },
        { type: 'paragraph', text: '不要只报一个价格。用“基础执行 / 商业系统 / 战略顾问”三档锚定，既守住利润下限，又打开溢价空间。' },
      ],
    },
    {
      id: 'daily-course-1128',
      category: 'daily_course',
      issueNumber: 'DAILY · 11.28',
      date: '2026-11-28',
      title: '用 AI + AE 做演唱会开场短片',
      subtitle: '静帧锁风格、图生视频、AE-BeatSync 自动卡点。',
      tags: ['每日更新课', 'AI 视频', 'AE-BeatSync'],
      accessTier: 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 100%)',
      coverImage: './visuals/xuliang-live.jpg',
      promptCode:
        'Monumental concert stage visual, obsidian structure with glowing ember fissures, volumetric laser beams through dark fog, cinematic anamorphic lens --ar 16:9',
      styleRefCode: '',
      readMinutes: 10,
      contentBlocks: [
        { type: 'heading', text: '今日目标：跑通一条动态开场 Demo' },
        { type: 'paragraph', text: '同样用图生视频，差距在于前期的暗调光影锚定，和后期有呼吸感的节拍卡点。' },
        {
          type: 'bullet_list',
          items: [
            '用同一组风格码生成 4 张光影统一的分镜首帧。',
            '图生视频时运动幅度控制在中低档，强调镜头推进。',
            '在 AE 里用 AE-BeatSync 识别重拍，完成卡点合成。',
          ],
        },
      ],
    },
    {
      id: 'daily-course-1127',
      category: 'daily_course',
      issueNumber: 'DAILY · 11.27',
      date: '2026-11-27',
      title: '香氛海报：真实的玻璃焦散',
      subtitle: '三组材质控制词，告别 AI 假反光。',
      tags: ['每日更新课', '商业海报'],
      accessTier: 'tier199',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #54423A 100%)',
      coverImage: G('course-glass-perfume'),
      promptCode:
        'Luxury perfume bottle on raw volcanic basalt, caustic light refraction through amber glass, chiaroscuro studio lighting, macro 85mm --ar 4:5',
      styleRefCode: '',
      readMinutes: 8,
      contentBlocks: [
        { type: 'heading', text: '关键：焦散折射 + 粗糙基底' },
        { type: 'paragraph', text: '光滑的产品主体，要搭配粗粝的基底（玄武岩、拉丝金属），才能衬出精密和昂贵感。' },
      ],
    },
    {
      id: 'daily-course-1126',
      category: 'daily_course',
      issueNumber: 'DAILY · 11.26',
      date: '2026-11-26',
      title: '电影感自媒体封面公式',
      subtitle: '暗底、轮廓光、大字留白。',
      tags: ['每日更新课', '封面'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #1D1E1F 0%, #48515B 100%)',
      coverImage: G('course-cover-portrait'),
      promptCode: 'Cinematic close-up portrait, intense orange rim light against deep shadow, editorial typography space on left, film grain --ar 3:4',
      styleRefCode: '',
      readMinutes: 11,
      contentBlocks: [
        { type: 'heading', text: '封面决定了大部分点击' },
        { type: 'paragraph', text: '本节拆解风翮自用的“暗底 + 高反差轮廓光 + 极简大字留白”封面模板。' },
      ],
    },
    {
      id: 'daily-topic-1128',
      category: 'daily_topic',
      issueNumber: 'HOT TOPIC · 11.28',
      date: '2026-11-28',
      title: '「普通出图 vs 系统出图」同题对比',
      subtitle: '用前后反差，吸引愿意为品质买单的客户。',
      tags: ['今日选题', '风格码'],
      accessTier: 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 100%)',
      coverImage: './visuals/xuliang-detail.jpg',
      promptCode:
        'Avant-garde dark editorial key visual, brushed titanium sculpture with molten orange light seams, dramatic shadow, clean negative space --ar 3:4',
      styleRefCode: '',
      readMinutes: 6,
      contentBlocks: [
        { type: 'heading', text: '今日选题钩子' },
        { type: 'paragraph', text: '同一个需求，做两版：普通直出 vs 用审美系统做的版本。既展示你的控场力，也帮你筛出好客户。' },
        {
          type: 'bullet_list',
          items: ['封面：前后对比，一眼看出差距。', '开头三秒：先给普通版，再切到系统版。', '结尾：引导评论“风格码”，进入私域。'],
        },
      ],
    },
    {
      id: 'daily-topic-1127',
      category: 'daily_topic',
      issueNumber: 'HOT TOPIC · 11.27',
      date: '2026-11-27',
      title: '年底旺季：发一张宽幅舞台概念图',
      subtitle: '瞄准年会、音乐节和发布会的视觉需求。',
      tags: ['成交型选题', '舞台视觉'],
      accessTier: 'tier199',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #4A6285 100%)',
      coverImage: './visuals/en-detail-1.jpg',
      promptCode:
        'Panoramic curved LED stage screen visual, monolithic totem emerging from glowing ember particles, deep obsidian background, stadium lighting --ar 21:9',
      styleRefCode: '',
      readMinutes: 7,
      contentBlocks: [
        { type: 'heading', text: '为什么年底要发宽幅舞台图？' },
        { type: 'paragraph', text: '年底是年会、演出和发布会集中的时候。宽画幅、有纵深的舞台主视觉，能把你和普通平面设计区分开。' },
      ],
    },
  ],
};

// —— Storage: published (remote JSON) vs. draft (admin local) ——
const DRAFT_KEY = 'fry_cms_draft_v4';
const PREVIEW_KEY = 'fry_preview_draft';

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function deepMerge<T>(base: T, override: unknown): T {
  if (override === undefined || override === null) return base;
  if (Array.isArray(base)) return (Array.isArray(override) ? override : base) as T;
  if (isPlainObject(base) && isPlainObject(override)) {
    const out: Record<string, unknown> = { ...base };
    for (const key of Object.keys(override)) {
      out[key] = key in base ? deepMerge((base as Record<string, unknown>)[key], override[key]) : override[key];
    }
    return out as T;
  }
  return (typeof override === typeof base ? override : base) as T;
}

export function normalizeDb(raw: unknown): SiteCmsDatabase {
  if (!isPlainObject(raw)) return INITIAL_CMS_DB;
  return deepMerge(INITIAL_CMS_DB, raw);
}

export function loadDraft(): SiteCmsDatabase | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? normalizeDb(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveDraft(db: SiteCmsDatabase): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(db));
  } catch (err) {
    alert('草稿保存失败：可能是图片太大超出浏览器存储上限。请换更小的图片。');
    console.error(err);
  }
}

export function clearDraft(): void {
  localStorage.removeItem(DRAFT_KEY);
}

export function isPreviewMode(): boolean {
  return localStorage.getItem(PREVIEW_KEY) === '1';
}

export function setPreviewMode(on: boolean): void {
  if (on) localStorage.setItem(PREVIEW_KEY, '1');
  else localStorage.removeItem(PREVIEW_KEY);
}

export async function fetchPublishedDb(): Promise<SiteCmsDatabase | null> {
  try {
    const res = await fetch(`./cms-data.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return normalizeDb(await res.json());
  } catch {
    return null;
  }
}

export const TIER_RANK: Record<AccessTier, number> = { free: 0, tier199: 1, tier998: 2, tier3999: 3 };

export const TIER_LABELS: Record<AccessTier, { label: string; colorClass: string }> = {
  free: { label: '免费', colorClass: 'bg-[#D1F48C] text-[#273416] border-[#7CB518]/30 font-bold' },
  tier199: { label: '¥199 会员', colorClass: 'bg-[#C3DBFF] text-[#0A0D27] border-[#5B8DEF]/30 font-bold' },
  tier998: { label: '¥998 全课通', colorClass: 'bg-[#FFB8FC] text-[#9A0103] border-[#9A0103]/20 font-bold' },
  tier3999: { label: '¥3999 合伙人', colorClass: 'bg-[#FFFA64] text-[#441F16] border-[#441F16]/25 font-bold' },
};

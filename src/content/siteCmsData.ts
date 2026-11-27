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
  name: string;
  shortTitle: string;
  englishName: string;
  badge: string;
  category: 'AI 效率工具' | 'AE 视觉插件' | '工作台系统';
  summary: string;
  coverImage: string;
  features: string[];
  unlockTier: AccessTier;
  unlockLabel: string;
  directUrl: string;
  isBaseThree?: boolean;
}

export interface AssetItem {
  id: string;
  name: string;
  shortTitle: string;
  type: '纹理素材' | '风格码库' | '提示词库' | 'Notion 模板';
  spec: string;
  summary: string;
  coverImage: string;
  priceLabel: string;
  unlockTier: AccessTier;
  previewCode?: string;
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

export interface PersonaCard {
  id: string;
  index: string;
  roleTitle: string;
  painPoint: string;
  outcomeTitle: string;
  outcomeDesc: string;
  recommendedPath: string;
  coverImage: string;
}

export interface SiteCmsDatabase {
  updatedAt: string;
  hero: {
    eyebrow: string;
    title: string;
    highlightLine: string;
    subtitle: string;
    stats: {
      weeklyCourses: number;
      toolsCount: number;
      dailyPromptsCount: string;
      communityMembers: string;
    };
  };
  valueProposition: {
    sectionTitle: string;
    sectionSubtitle: string;
    coreSlogan: string;
    personas: PersonaCard[];
  };
  membershipTiers: MembershipTier[];
  tools: ToolItem[];
  assets: AssetItem[];
  posts: ArticlePost[];
}

export const INITIAL_CMS_DB: SiteCmsDatabase = {
  updatedAt: '2026-11-28',
  hero: {
    eyebrow: '个人风人院 · AI 视觉与一人公司系统',
    title: '用 AI 提升审美，做高价与溢价',
    highlightLine: '做成你的一人公司',
    subtitle:
      '集结《设计思维觉醒课》、每日连载实操课、自研 AI/AE 工具插件、高审美纹理资产与每日热点选题灵感。',
    stats: {
      weeklyCourses: 7,
      toolsCount: 6,
      dailyPromptsCount: '365+ 组',
      communityMembers: '650+ 创作者',
    },
  },
  valueProposition: {
    sectionTitle: '用 AI 提升审美，做成一人公司',
    sectionSubtitle: '无论你处于哪个阶段，这里都有从低价执行走向高溢价资产的完整路径',
    coreSlogan: '用 AI 提升审美做高价、做溢价，做成你的一人公司',
    personas: [
      {
        id: 'persona-1',
        index: '01',
        roleTitle: '陷入低价内卷的视觉设计师',
        painPoint: '每天熬夜改稿，单价却被越压越低，缺乏高客单定价权。',
        outcomeTitle: '建立高溢价商业审美体系',
        outcomeDesc: '掌握赛事与演唱会级 70/20/5/5 审美控场体系，把普通执行升级为高客单整体视觉方案。',
        recommendedPath: '设计思维觉醒课 + 风格码库',
        coverImage: './visuals/en-cover.jpg',
      },
      {
        id: 'persona-2',
        index: '02',
        roleTitle: '出图靠碰运气的 AI 创作者',
        painPoint: '提示词时灵时不灵，做不出 50 张角色与光影统一的商业交付。',
        outcomeTitle: '掌握工业化 AI 视觉产线',
        outcomeDesc: '用《每日更新课》与 PromptAtlas 建立专属视觉 DNA 与角色一致性流水线。',
        recommendedPath: '998/年 全课通 + PromptAtlas',
        coverImage:
          'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/a49eb3e1-demo-fluted-glass-challenger.webp',
      },
      {
        id: 'persona-3',
        index: '03',
        roleTitle: '有审美没流量的独立手艺人',
        painPoint: '作品做得好却没人看，不知道每天发什么选题能带来精准客户。',
        outcomeTitle: '每日热点选题 + 私域成交',
        outcomeDesc: '每天直接复用「今日热门选题灵感」与 TopicAgent 倒三角选题库，吸引高预算甲方。',
        recommendedPath: '今日热门选题 + 199/998 会员',
        coverImage: './visuals/xuliang-live.jpg',
      },
      {
        id: 'persona-4',
        index: '04',
        roleTitle: '准备搭建一人公司的操盘手',
        painPoint: '一个人精力有限，缺乏成熟的商业产品矩阵、执行监督与项目合作圈。',
        outcomeTitle: '风哥每日打卡陪跑 + 新品分销',
        outcomeDesc: '加入 3999/年高阶圈层，风哥每日打卡监督、内部直播复盘、对接项目合作与全产品分销权。',
        recommendedPath: '3999/年 一人公司合伙人',
        coverImage:
          'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ai-demo-tessoro-uber-hero-261027021936.webp',
      },
    ],
  },
  membershipTiers: [
    {
      id: 'tier199',
      name: '基础创作者会员',
      badge: 'TIER 01 // 入门钩子首选',
      price: '199',
      period: '元 / 会员',
      tagline: '解锁 3 款基础工具 + 每日社群选题与高审美风格码',
      featured: false,
      ctaText: '开通 199 元会员',
      purchaseUrl: 'TODO',
      highlights: [
        '解锁 3 个基础工具（PromptAtlas / TopicAgent / AE-BeatSync）',
        '加入社群获取每日热点选题资讯推送',
        '每天推送高审美提示词及 Midjourney 风格码（--sref）',
        '解锁网站部分课程与每日连载试听权限',
      ],
    },
    {
      id: 'tier998',
      name: '全课通年费会员',
      badge: 'TIER 02 // 全站课程订阅制',
      price: '998',
      period: '元 / 年',
      tagline: '风人院所有课程权限全部打开，全年连载无限学习',
      featured: true,
      ctaText: '开通 998 元/年 全课通',
      purchaseUrl: 'TODO',
      highlights: [
        '包含《设计思维觉醒课》完整核心体系课程',
        '包含《AI 高级图像课》全部 13 大核心与工作室模块',
        '「风人院」所有课程权限全部打开（含全年《每日更新课》）',
        '包含 199 档全部工具、每日热点选题与高审美风格码权益',
      ],
    },
    {
      id: 'tier3999',
      name: '一人公司高阶合伙人',
      badge: 'TIER 03 // 陪跑 + 合作 + 分销权',
      price: '3999',
      period: '元 / 年',
      tagline: '风哥每日打卡监督 + 内部直播 + 全站全开 + 新品分销权',
      featured: false,
      ctaText: '申请 3999 元/年 合伙人',
      purchaseUrl: 'TODO',
      highlights: [
        '1. 加入专属高级社群，提供真实商业项目合作与派单机会',
        '2. 每天风哥专属陪你打卡成长、监督你，定期内部直播交流',
        '3. 解锁所有网站功能（全套课程 + 全部工具插件 + 全部素材库）',
        '4. 享有所有新产品的第一体系体验、永久使用权及官方分销权',
      ],
    },
  ],
  tools: [
    {
      id: 'prompt-atlas',
      name: 'PromptAtlas 提示词中枢',
      shortTitle: 'PromptAtlas 视觉中枢',
      englishName: 'PROMPT ATLAS (MAC / WIN)',
      badge: '199解锁 · 基础工具 #1',
      category: 'AI 效率工具',
      summary: '可视化管理上千组高审美风格码与 Alpha 提示词模板，一键组合专属视觉 DNA。',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/f949a695-demo-tessoro-color-panels.webp',
      features: [
        '可视化管理高审美风格码与光影提示词',
        '一键复制结构化 Alpha 提示词公式',
        '支持 Mac 与 Windows 双端同步',
      ],
      unlockTier: 'tier199',
      unlockLabel: '199 元及以上会员免费解锁',
      directUrl: '#/solo-company',
      isBaseThree: true,
    },
    {
      id: 'topic-agent',
      name: 'TopicAgent 选题验证器',
      shortTitle: 'TopicAgent 选题 Agent',
      englishName: 'TOPIC VALIDATION AGENT',
      badge: '199解锁 · 基础工具 #2',
      category: 'AI 效率工具',
      summary: '基于倒三角选题法则，自动拆解流量型、信任型、成交型爆款选题与封面钩子。',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/6237fbdf-demo-ad-esprune.webp',
      features: [
        '每日分析设计/AI 赛道高赞爆款选题逻辑',
        '自动生成高点击率封面文案与前三秒钩子',
        '直连风人院每日热门选题灵感库',
      ],
      unlockTier: 'tier199',
      unlockLabel: '199 元及以上会员免费解锁',
      directUrl: '#/solo-company',
      isBaseThree: true,
    },
    {
      id: 'ae-beatsync',
      name: 'AE-BeatSync 节拍同步',
      shortTitle: 'AE-BeatSync 节拍插件',
      englishName: 'AFTER EFFECTS BEATSYNC',
      badge: '199解锁 · 基础工具 #3',
      category: 'AE 视觉插件',
      summary: '自动识别音频鼓点与能量峰值，一键在 AE 中生成卡点标记与关键帧律动。',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ai-demo-tessoro-spotify-bars-261027021139.webp',
      features: [
        '毫秒级音频鼓点检测与图层自动切分',
        '内置演唱会 VJ 与短视频高燃卡点预设',
        '节省动态设计师 70% 机械对轨时间',
      ],
      unlockTier: 'tier199',
      unlockLabel: '199 元及以上会员免费解锁',
      directUrl: '#/solo-company',
      isBaseThree: true,
    },
    {
      id: 'deep-dive',
      name: 'DeepDive 视觉深度拆解台',
      shortTitle: 'DeepDive 拆解工作台',
      englishName: 'DEEP DIVE WORKBENCH',
      badge: '高阶系统工作台',
      category: '工作台系统',
      summary: '将大师作品与商业方案拆解为结构化知识卡片，沉淀你个人的审美护城河。',
      coverImage: './visuals/xuliang-cover.jpg',
      features: [
        '多维视觉拆解（构图 / 光影 / 色彩预算）',
        '与风人院每日课程及知识库无缝联动',
      ],
      unlockTier: 'tier3999',
      unlockLabel: '3999 元/年 会员全功能解锁',
      directUrl: '#/solo-company',
    },
    {
      id: 'ae-orbit-depth',
      name: 'AE 空间环绕与纵深穿梭套装',
      shortTitle: 'AE 空间阵列插件套装',
      englishName: 'AE 3D ORBIT & DEPTH SHUTTLE',
      badge: 'AE 三维空间套装',
      category: 'AE 视觉插件',
      summary: '一键在 AE 中构建三维环形阵列与相机纵深穿梭路径，轻松做出大片级空间镜头。',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ai-demo-tessoro-spotify-discs-261027021139.webp',
      features: [
        '一键生成三维环形矩阵与纵深镜头穿梭',
        '配备 AE-ScriptHub 脚本中枢统一管理面板',
      ],
      unlockTier: 'tier3999',
      unlockLabel: '3999 元/年 会员全功能解锁',
      directUrl: '#/solo-company',
    },
    {
      id: 'cf-hud-studio',
      name: 'HUD Studio 科技界面生成器',
      shortTitle: 'HUD Studio 界面生成',
      englishName: 'CF HUD STUDIO',
      badge: '新品第一体系体验',
      category: '工作台系统',
      summary: '面向赛事包装、科幻概念与舞台大屏的 HUD / FUI 精密图形参数化生成工具。',
      coverImage: './visuals/en-detail-1.jpg',
      features: [
        '实时参数化调节刻度、雷达与动态数据流',
        '3999 会员享有第一体系体验、使用权及分销权',
      ],
      unlockTier: 'tier3999',
      unlockLabel: '3999 元/年 专享使用与分销权',
      directUrl: '#/solo-company',
    },
  ],
  assets: [
    {
      id: 'texture-master-pack',
      name: '纹理大师套装（4K/8K 商业纹理包）',
      shortTitle: '纹理大师套装',
      type: '纹理素材',
      spec: '4K / 8K 无缝材质 · 商业可用',
      summary: '十年商业项目沉淀的金属、胶片颗粒、战损肌理与暗调纹理合集，一秒拉开画面质感。',
      coverImage: './visuals/en-detail-2.jpg',
      priceLabel: '单买 ¥39.9 / 会员内含',
      unlockTier: 'tier998',
      previewCode: 'ASSET // TEXTURE-MASTER-4K',
      directUrl: '#/solo-company',
    },
    {
      id: 'daily-sref-vault',
      name: '高审美 Midjourney 风格码图鉴库',
      shortTitle: '高审美 --sref 风格码库',
      type: '风格码库',
      spec: '每日持续更新 · 附光影参数对照',
      summary: '拒绝塑料 AI 感。收录电影级暗调、高级编辑感、东方先锋等实测可用 --sref 风格码。',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/a49eb3e1-demo-fluted-glass-challenger.webp',
      priceLabel: '199 元及以上会员每日推送',
      unlockTier: 'tier199',
      previewCode: '--sref 5920184729 --stylize 350 --v 6.1',
      directUrl: '#/solo-company',
    },
    {
      id: 'cinematic-prompt-json',
      name: '电影感光影 Midjourney 提示词库',
      shortTitle: '电影感光影 JSON 词库',
      type: '提示词库',
      spec: '结构化 JSON + Alpha 公式',
      summary: '涵盖商业海报、演唱会概念设定、品牌主视觉的光影、机位、材质结构化提示词词典。',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ai-demo-tessoro-universal-hero-261027021940.webp',
      priceLabel: '998 / 3999 会员解锁',
      unlockTier: 'tier998',
      previewCode: 'Volumetric amber rim light, 35mm anamorphic...',
      directUrl: '#/solo-company',
    },
    {
      id: 'solo-company-notion',
      name: '一人公司 Notion 系统 + 100个选题库',
      shortTitle: '一人公司 Notion 模板',
      type: 'Notion 模板',
      spec: '含 12 周工作法 + 私域报价 SOP',
      summary: '从个人商业定位白皮书、倒三角选题排期到客户顾问式报价单的一站式操作系统。',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/30f5f02c-demo-swirl-hero.webp',
      priceLabel: '3999 元/年 会员专享',
      unlockTier: 'tier3999',
      previewCode: 'NOTION // SOLO-COMPANY-OS',
      directUrl: '#/solo-company',
    },
  ],
  posts: [
    // —— 1. 设计思维觉醒课（标题全部精简为单行黄金长度，配高清视觉图） ——
    {
      id: 'awakening-01',
      category: 'awakening_course',
      issueNumber: 'MODULE 01 · 觉醒篇',
      date: '2026-11-28',
      title: '做了5年图，为何单价破不了千？',
      subtitle: '拆解「执行美工」与「高溢价视觉导演」的底层商业认知分水岭。',
      tags: ['设计思维觉醒课', '商业溢价', '审美系统'],
      accessTier: 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 100%)',
      coverImage: './visuals/en-cover.jpg',
      readMinutes: 12,
      contentBlocks: [
        {
          type: 'heading',
          text: '一、客户买单的从来不是“软件工时”，而是“确定性的商业结果”',
        },
        {
          type: 'paragraph',
          text: '很多设计师习惯用“我熬了三个通宵、改了八版细节”来证明自己的价值。但在商业市场里，按工时计价注定陷入低价内卷。当你把定位从“帮客户把字排好看的美工”切换到“用视觉帮品牌建立溢价的导演”，报价逻辑才会彻底改变。',
        },
        {
          type: 'quote',
          text: '一张图只能卖一次工时；一套经过验证的审美系统与工作流，可以重复卖一百次。',
        },
        {
          type: 'bullet_list',
          items: [
            '第 1 步 · 审美解构：把模糊的“高级感”拆解为可量化的色板预算（70/20/5/5）、光影反差与字体秩序。',
            '第 2 步 · AI 杠杆化：用 Alpha 提示词系统与风格码替代低效手搓，把 3 天的工作量压缩到 30 分钟。',
            '第 3 步 · 商业资产化：将你的设计过程沉淀为工具、预设包、课程与高客单顾问服务。',
          ],
        },
      ],
    },
    {
      id: 'awakening-02',
      category: 'awakening_course',
      issueNumber: 'MODULE 02 · 溢价篇',
      date: '2026-11-28',
      title: '高客单视觉的 70/20/5/5 光影法则',
      subtitle: '源自国际电竞赛事主视觉与大型演唱会现场的工业级审美控场术。',
      tags: ['设计思维觉醒课', '高审美法则', '色彩预算'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #4A6285 100%)',
      coverImage: './visuals/xuliang-cover.jpg',
      readMinutes: 18,
      contentBlocks: [
        {
          type: 'heading',
          text: '一、为什么大多数 AI 出图一看就很“廉价”？',
        },
        {
          type: 'paragraph',
          text: '塑料感、全画面高饱和、没有暗部呼吸空间——这是 90% 初学者用 AI 做图的通病。真正能卖出高价的商业视觉，一定遵循严格的克制感。',
        },
        {
          type: 'prompt_box',
          text: '高审美暗调编辑感视觉基底公式（可直接用于 Midjourney / Flux）：',
          code: 'Editorial dark minimalist visual, 70% deep ink charcoal canvas (#171819), 20% warm mid-tone shadow, 5% vibrant ember orange accent (#FF5900), subtle volumetric rim lighting, fine film grain, shot on 50mm f/1.4 --ar 16:9 --stylize 300',
        },
      ],
    },
    {
      id: 'awakening-03',
      category: 'awakening_course',
      issueNumber: 'MODULE 03 · 架构篇',
      date: '2026-11-28',
      title: 'Alpha 提示词与 50 张角色一致性',
      subtitle: '从玄学抽卡到稳定产线，建立你自己的「视觉 DNA」与提示词工厂。',
      tags: ['设计思维觉醒课', 'Alpha提示词', '角色一致性'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #1D1E1F 0%, #54423A 100%)',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ai-demo-tessoro-uber-hero-261027021936.webp',
      readMinutes: 25,
      contentBlocks: [
        {
          type: 'heading',
          text: '一、商业客户要的不是“一张神图”，而是“整套可控交付”',
        },
        {
          type: 'paragraph',
          text: '本讲完整拆解风翮内部使用的 ChatGPT/Claude → Midjourney/ComfyUI 批量生产流水线，确保跨海报、跨分镜的角色与视觉语言高度统一。',
        },
      ],
    },
    {
      id: 'awakening-04',
      category: 'awakening_course',
      issueNumber: 'MODULE 04 · 变现篇',
      date: '2026-11-28',
      title: '黄金圈定位与高溢价三档报价 SOP',
      subtitle: '不做被动比价的乙方，用顾问式诊断把单次设计费提升 3–5 倍。',
      tags: ['设计思维觉醒课', '报价SOP', '一人公司'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #8FA7C7 100%)',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/a5646066-hex-native-poster.webp',
      readMinutes: 20,
      contentBlocks: [
        {
          type: 'heading',
          text: '一、三档锚定报价法',
        },
        {
          type: 'paragraph',
          text: '永远不要只给客户报一个干巴巴的价格。通过「基础执行档 / 商业系统档 / 战略顾问档」三档梯度锚定，既锁住利润下限，又打开高溢价空间。',
        },
      ],
    },

    // —— 2. 每日更新课程 ——
    {
      id: 'daily-course-1128',
      category: 'daily_course',
      issueNumber: 'DAILY #042 · 11.28',
      date: '2026-11-28',
      title: '15分钟做出演唱会级高燃开场短片',
      subtitle: '从静帧风格锁定、图生视频动态延展到 AE-BeatSync 音频鼓点自动卡点。',
      tags: ['每日更新课', 'AI视频工作流', 'AE-BeatSync'],
      accessTier: 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 65%, #171819 100%)',
      coverImage: './visuals/xuliang-live.jpg',
      promptCode:
        'Monumental concert stage visual, monolithic obsidian structure with glowing ember fissures, volumetric laser beams cutting through dark atmospheric fog, cinematic anamorphic lens --ar 16:9 --sref 3910482910 --stylize 400',
      styleRefCode: '--sref 3910482910 --sw 150',
      readMinutes: 10,
      contentBlocks: [
        {
          type: 'heading',
          text: '今日实操目标：15 分钟跑通高溢价动态开场 Demo',
        },
        {
          type: 'paragraph',
          text: '为什么同样用 Runway / 可灵生成视频，别人的看起来像百万级演唱会大屏，自己的像 PPT 轮播？核心差距在于「前期暗调光影锚定」与「后期呼吸感节拍卡点」。',
        },
        {
          type: 'bullet_list',
          items: [
            'Step 1：使用今日附赠的高审美风格码生成 4 张统一光影基调的分镜首帧。',
            'Step 2：导入图生视频工具，运动幅度控制在中低档（强调镜头推进感）。',
            'Step 3：拖入 AE，打开基础工具「AE-BeatSync」，一键识别 BGM 重拍并完成卡点合成。',
          ],
        },
        {
          type: 'prompt_box',
          text: '今日随课练习提示词 & 风格码（点击可一键复制）：',
          code: 'Monumental concert stage visual, monolithic obsidian structure with glowing ember fissures, volumetric laser beams cutting through dark atmospheric fog, cinematic anamorphic lens --ar 16:9 --sref 3910482910 --stylize 400',
        },
      ],
    },
    {
      id: 'daily-course-1127',
      category: 'daily_course',
      issueNumber: 'DAILY #041 · 11.27',
      date: '2026-11-27',
      title: '高奢香氛海报：真实琉璃焦散折射',
      subtitle: '告别 AI 假反光，3 组材质控制词让商业提案直达大牌电商主图标准。',
      tags: ['每日更新课', '商业海报', '材质光影'],
      accessTier: 'tier199',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #54423A 100%)',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/a49eb3e1-demo-fluted-glass-challenger.webp',
      promptCode:
        'Luxury perfume bottle resting on raw volcanic basalt stone, caustic light refraction through thick amber glass, dramatic chiaroscuro studio lighting, macro photography 85mm --ar 4:5 --sref 1094827561',
      styleRefCode: '--sref 1094827561',
      readMinutes: 8,
      contentBlocks: [
        {
          type: 'heading',
          text: '商业静物溢价的关键：焦散折射（Caustics）与粗糙基底对比',
        },
        {
          type: 'paragraph',
          text: '在做高客单消费品视觉时，光滑的产品主体必须搭配具有自然粗粝感的环境基底（如玄武岩、拉丝暗金属），才能立刻烘托出产品的精密与昂贵感。',
        },
      ],
    },
    {
      id: 'daily-course-1126',
      category: 'daily_course',
      issueNumber: 'DAILY #040 · 11.26',
      date: '2026-11-26',
      title: '3秒锁住划屏：电影感自媒体封面公式',
      subtitle: '一人公司获客必修：用高反差轮廓光封面把笔记点击率提升 200%。',
      tags: ['每日更新课', '自媒体封面', '电影感光影'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #1D1E1F 0%, #48515B 100%)',
      coverImage:
        'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/30f5f02c-demo-swirl-hero.webp',
      promptCode:
        'Cinematic close-up portrait, intense rim light in burnt orange (#FF5900) against deep shadow (#171819), editorial magazine typography space on left, Kodak Portra 400 grain --ar 3:4',
      styleRefCode: '--sref 8472910384',
      readMinutes: 11,
      contentBlocks: [
        {
          type: 'heading',
          text: '为什么你的干货很硬，但小红书/抖音播放量卡在 500？',
        },
        {
          type: 'paragraph',
          text: '在信息流里，封面决定了 80% 的生死。本节每日课拆解风翮自用的「暗底 + 高反差轮廓光 + 极简大字留白」封面生产模板。',
        },
      ],
    },

    // —— 3. 今日热门选题灵感 ——
    {
      id: 'daily-topic-1128',
      category: 'daily_topic',
      issueNumber: 'HOT TOPIC · 11.28',
      date: '2026-11-28',
      title: '「普通美工 vs AI 视觉导演」同题对比',
      subtitle: '近 48 小时高赞话题拆解：用「改稿前后反差」精准吸引高预算甲方。',
      tags: ['今日热点选题', '倒三角选题库', '高审美风格码'],
      accessTier: 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 100%)',
      coverImage: './visuals/xuliang-detail.jpg',
      promptCode:
        'Avant-garde dark editorial key visual, brushed titanium sculpture with molten orange light seams, dramatic shadow play, ultra-clean negative space --ar 3:4 --sref 5920184729 --stylize 350',
      styleRefCode: '--sref 5920184729 --stylize 350',
      readMinutes: 6,
      contentBlocks: [
        {
          type: 'heading',
          text: '🔥 今日热门选题钩子（拿去即拍 / 即发）',
        },
        {
          type: 'paragraph',
          text: '最近两天设计赛道互动率最高的话题是「甲方给的 500 块参考图 vs 我用 AI 审美系统做出的 5000 块交付方案」。这种选题既展示了高审美控场力，又能直接筛选出优质客户！',
        },
        {
          type: 'prompt_box',
          text: '🎨 今日社群推送 · 高审美暗调金属风格码 & 提示词：',
          code: 'Avant-garde dark editorial key visual, brushed titanium sculpture with molten orange light seams, dramatic shadow play, ultra-clean negative space --ar 3:4 --sref 5920184729 --stylize 350',
        },
      ],
    },
    {
      id: 'daily-topic-1127',
      category: 'daily_topic',
      issueNumber: 'HOT TOPIC · 11.27',
      date: '2026-11-27',
      title: '年底演出旺季：发一条 21:9 舞台概念图',
      subtitle: '成交型选题拆解：瞄准年底品牌盛典、音乐节与发布会预算的高溢价切入点。',
      tags: ['成交型选题', '舞台视觉', '每日提示词'],
      accessTier: 'tier199',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #4A6285 100%)',
      coverImage: './visuals/en-detail-1.jpg',
      promptCode:
        'Panoramic curved LED stage screen visual, neo-oriental monolithic totem emerging from glowing ember particles, deep obsidian background, stadium volumetric lighting --ar 21:9 --sref 7738291045',
      styleRefCode: '--sref 7738291045',
      readMinutes: 7,
      contentBlocks: [
        {
          type: 'heading',
          text: '💡 为什么年底一定要发 21:9 宽画幅舞台概念图？',
        },
        {
          type: 'paragraph',
          text: '每年 11-12 月是各类品牌盛典、演唱会与大型年会的视觉采购高峰。用 21:9 超宽画幅展示具有空间纵深感的舞台主视觉，能瞬间把你和普通平面美工区分开。',
        },
      ],
    },
  ],
};

const LOCAL_CMS_STORAGE_KEY = 'windwings_fengrenyuan_cms_v3';

export function loadCmsDatabase(): SiteCmsDatabase {
  try {
    const raw = localStorage.getItem(LOCAL_CMS_STORAGE_KEY);
    if (!raw) return INITIAL_CMS_DB;
    const parsed = JSON.parse(raw) as SiteCmsDatabase;
    if (!parsed || !Array.isArray(parsed.posts) || !Array.isArray(parsed.membershipTiers)) {
      return INITIAL_CMS_DB;
    }
    return parsed;
  } catch {
    return INITIAL_CMS_DB;
  }
}

export function saveCmsDatabase(db: SiteCmsDatabase): void {
  try {
    localStorage.setItem(LOCAL_CMS_STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Failed to save CMS data to localStorage:', err);
  }
}

export function resetCmsDatabase(): SiteCmsDatabase {
  try {
    localStorage.removeItem(LOCAL_CMS_STORAGE_KEY);
  } catch {
    // ignore
  }
  return INITIAL_CMS_DB;
}

export const TIER_LABELS: Record<AccessTier, { label: string; colorClass: string }> = {
  free: {
    label: '免费公开',
    colorClass: 'bg-[#D1F48C] text-[#273416] border-[#7CB518]/30 font-bold',
  },
  tier199: {
    label: '¥199 会员',
    colorClass: 'bg-[#C3DBFF] text-[#0A0D27] border-[#5B8DEF]/30 font-bold',
  },
  tier998: {
    label: '¥998 全课通',
    colorClass: 'bg-[#FFB8FC] text-[#9A0103] border-[#9A0103]/20 font-bold',
  },
  tier3999: {
    label: '¥3999 合伙人',
    colorClass: 'bg-[#FFFA64] text-[#441F16] border-[#441F16]/25 font-bold',
  },
};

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
  englishName: string;
  badge: string;
  category: 'AI 效率工具' | 'AE 视觉插件' | '工作台系统';
  summary: string;
  features: string[];
  unlockTier: AccessTier;
  unlockLabel: string;
  directUrl: string;
  isBaseThree?: boolean; // 是否属于 199 会员解锁的 3 个基础工具
}

export interface AssetItem {
  id: string;
  name: string;
  type: '纹理素材' | '风格码库' | '提示词库' | 'Notion 模板';
  spec: string;
  summary: string;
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
    eyebrow: 'WINDWINGS · 个人风人院 // AI 视觉与一人公司实战系统',
    title: '用 AI 提升审美做高价、做溢价，',
    highlightLine: '做成你的一人公司。',
    subtitle:
      '集结设计思维觉醒课、每日连载实操课、自研 AI/AE 效率工具、高审美素材资产与每日热点选题灵感。少卖时间，多卖系统资产。',
    stats: {
      weeklyCourses: 7,
      toolsCount: 7,
      dailyPromptsCount: '365+ 组',
      communityMembers: '650+ 创作者',
    },
  },
  valueProposition: {
    sectionTitle: '适合谁加入「个人风人院」？',
    sectionSubtitle:
      '告别低价美工内卷——用 AI 提升审美做高价、做溢价，做成你的一人公司',
    coreSlogan: '用 AI 提升审美做高价、做溢价，做成你的一人公司',
    personas: [
      {
        id: 'persona-1',
        index: '01',
        roleTitle: '陷入低价内卷的视觉 / 职场设计师',
        painPoint: '每天画图剪片改稿到深夜，单价被越压越低，随时担心被更便宜的执行替代。',
        outcomeTitle: '建立高溢价商业审美体系',
        outcomeDesc:
          '通过《设计思维觉醒课》与风翮十年赛事/演唱会级视觉标准，把普通执行升级为高客单价整体视觉方案。',
        recommendedPath: '设计思维觉醒课 + 每日高审美风格码',
      },
      {
        id: 'persona-2',
        index: '02',
        roleTitle: '出图靠碰运气的 AI 创作者',
        painPoint: '存了一堆提示词却时灵时不灵，单张好看但做不出 50 张角色与光影统一的可交付作品。',
        outcomeTitle: '掌握工业化 AI 视觉产线',
        outcomeDesc:
          '结合《每日更新课》与 PromptAtlas 工具，建立专属视觉 DNA、风格码体系与角色一致性流水线。',
        recommendedPath: '998/年 全通课程订阅 + PromptAtlas 工具',
      },
      {
        id: 'persona-3',
        index: '03',
        roleTitle: '有审美没流量、不会变现的手艺人',
        painPoint: '作品做得好却没人看，不知道今天该发什么选题，有客户问价也不敢报高价。',
        outcomeTitle: '每日热点选题 + 顾问式私域成交',
        outcomeDesc:
          '每天直接复用「今日热门选题灵感」与 TopicAgent 倒三角选题库，打造高转化内容与自动成交漏斗。',
        recommendedPath: '今日热门选题灵感 + 199/998 会员社群',
      },
      {
        id: 'persona-4',
        index: '04',
        roleTitle: '准备搭建「一人公司」的独立操盘手',
        painPoint: '一个人精力有限，既要生产又要获客交付，缺乏成熟的商业产品矩阵与同行项目合作网络。',
        outcomeTitle: '风哥每日打卡陪跑 + 全产品分销与项目合作',
        outcomeDesc:
          '加入 3999/年 高阶圈层，每天风哥专属打卡监督、内部直播交流、承接项目合作，并享有全部新品体验与分销权。',
        recommendedPath: '3999/年 一人公司合伙人计划',
      },
    ],
  },
  membershipTiers: [
    {
      id: 'tier199',
      name: '风人院 · 基础创作者会员',
      badge: 'TIER 01 // 入门钩子首选',
      price: '199',
      period: '元 / 会员',
      tagline: '解锁 3 个核心基础工具 + 每日社群热点选题与高审美风格码推送',
      featured: false,
      ctaText: '开通 199 元会员',
      purchaseUrl: 'TODO',
      highlights: [
        '解锁 3 个自研基础工具（PromptAtlas 基础版 / TopicAgent 选题助手 / AE-BeatSync 节拍插件）',
        '加入风人院社群，每日获取热点选题资讯推送',
        '每天推送高审美 AI 提示词及 Midjourney 专属风格码（--sref）',
        '解锁网站部分基础课程与每日连载试听权限',
      ],
    },
    {
      id: 'tier998',
      name: '风人院 · 全课通年费会员',
      badge: 'TIER 02 // 最受欢迎 · 全课程订阅制',
      price: '998',
      period: '元 / 年',
      tagline: '「风人院」所有课程权限全部打开，全年持续连载无限学习',
      featured: true,
      ctaText: '开通 998 元/年 全通会员',
      purchaseUrl: 'TODO',
      highlights: [
        '包含《设计思维觉醒课》完整核心体系课程',
        '包含《AI 高级图像课》全部 13 大核心与工作室扩展模块',
        '「风人院」所有课程权限全部打开（含全年不断更新的《每日更新课》，订阅期内无限看）',
        '包含 199 档全部权益：3 个基础工具 + 每日社群热点选题 + 每日高审美提示词与风格码',
      ],
    },
    {
      id: 'tier3999',
      name: '一人公司 · 高阶陪跑合伙人',
      badge: 'TIER 03 // 商业闭环 & 项目合作 & 分销权',
      price: '3999',
      period: '元 / 年',
      tagline: '风哥每日打卡监督 + 内部直播 + 全站功能全开 + 新品分销合伙权',
      featured: false,
      ctaText: '申请加入 3999 元/年 一人公司计划',
      purchaseUrl: 'TODO',
      highlights: [
        '1. 加入专属高级社群，提供真实商业项目合作与派单机会',
        '2. 每天有风哥专属陪你一起打卡成长、监督执行，并定期举办内部直播互相交流',
        '3. 解锁所有网站功能（全套体系课 + 每日更新课 + 全部自研工具插件 + 全部素材资产库）',
        '4. 享有风哥所有新产品的第一体系内测体验、永久使用权及官方分销权',
      ],
    },
  ],
  tools: [
    {
      id: 'prompt-atlas',
      name: 'PromptAtlas · 提示词与风格码视觉中枢',
      englishName: 'PROMPT ATLAS (MAC / WIN)',
      badge: '199会员解锁 · 基础工具 #1',
      category: 'AI 效率工具',
      summary:
        '专为视觉设计师打造的 AI 提示词、Midjourney 风格码（--sref）与参考图本地管理工作台，一键组合高审美视觉 DNA。',
      features: [
        '可视化管理上千组高审美风格码与光影提示词',
        '一键复制结构化 Alpha 提示词模板',
        '支持 Mac 与 Windows 双端工作流同步',
      ],
      unlockTier: 'tier199',
      unlockLabel: '199 元及以上会员免费解锁',
      directUrl: '#/solo-company',
      isBaseThree: true,
    },
    {
      id: 'topic-agent',
      name: 'TopicAgent · 爆款选题验证 Agent',
      englishName: 'TOPIC VALIDATION AGENT',
      badge: '199会员解锁 · 基础工具 #2',
      category: 'AI 效率工具',
      summary:
        '基于倒三角选题法则的自媒体选题验证工具。输入领域关键词，自动拆解流量型、信任型、成交型选题结构。',
      features: [
        '每日抓取与分析设计/AI 领域高赞爆款选题逻辑',
        '自动生成高点击率电影感封面文案与钩子开头',
        '直连「一人公司」每日热门选题灵感库',
      ],
      unlockTier: 'tier199',
      unlockLabel: '199 元及以上会员免费解锁',
      directUrl: '#/solo-company',
      isBaseThree: true,
    },
    {
      id: 'ae-beatsync',
      name: 'AE-BeatSync · 智能音乐节拍同步插件',
      englishName: 'AFTER EFFECTS BEATSYNC',
      badge: '199会员解锁 · 基础工具 #3',
      category: 'AE 视觉插件',
      summary:
        '风翮现场视觉团队自用 AE 脚本插件。自动识别音频鼓点与能量峰值，一键生成卡点标记与关键帧律动。',
      features: [
        '毫秒级音频节拍检测与图层自动切分',
        '内置演唱会 VJ 与短视频高能卡点曲线预设',
        '大幅节省动态视觉设计师 70% 机械对轨时间',
      ],
      unlockTier: 'tier199',
      unlockLabel: '199 元及以上会员免费解锁',
      directUrl: '#/solo-company',
      isBaseThree: true,
    },
    {
      id: 'deep-dive',
      name: 'DeepDive · 视觉案例与知识深度拆解台',
      englishName: 'DEEP DIVE WORKBENCH',
      badge: '高阶工作台',
      category: '工作台系统',
      summary:
        '把碎片化的视觉参考、大师作品与商业方案转化为结构化知识卡片，构建设计师个人的审美护城河。',
      features: [
        '多维视觉拆解模板（构图 / 光影 / 色彩预算 / 商业溢价点）',
        '与风人院每日课程及知识库无缝联动',
      ],
      unlockTier: 'tier3999',
      unlockLabel: '3999 元/年 会员全功能解锁',
      directUrl: '#/solo-company',
    },
    {
      id: 'ae-orbit-depth',
      name: 'AE-OrbitArray & DepthShuttle · 空间阵列套装',
      englishName: 'AE 3D ORBIT & DEPTH SHUTTLE',
      badge: 'AE 插件套装',
      category: 'AE 视觉插件',
      summary:
        '快速在 After Effects 中构建三维环绕阵列与纵深镜头穿梭效果，轻松做出大片级空间镜头感。',
      features: [
        '一键生成三维环形矩阵与相机纵深穿梭路径',
        '配备 AE-ScriptHub 脚本中枢统一管理面板',
      ],
      unlockTier: 'tier3999',
      unlockLabel: '3999 元/年 会员全功能解锁',
      directUrl: '#/solo-company',
    },
    {
      id: 'cf-hud-studio',
      name: 'HUD Studio · 科技感 FUI 视觉生成工具',
      englishName: 'CF HUD STUDIO',
      badge: '新品内测体验',
      category: '工作台系统',
      summary:
        '面向赛事包装、科幻概念与舞台大屏的 HUD / FUI 精密图形参数化生成工具。',
      features: [
        '实时参数化调节刻度、雷达、网格与动态数据流面板',
        '3999 会员享有第一体系体验、使用权及分销权',
      ],
      unlockTier: 'tier3999',
      unlockLabel: '3999 元/年 会员专享体验与分销权',
      directUrl: '#/solo-company',
    },
  ],
  assets: [
    {
      id: 'texture-master-pack',
      name: '纹理大师套装（商业级高质感纹理资产包）',
      type: '纹理素材',
      spec: '4K / 8K 高精度无缝材质 · 商业可用',
      summary:
        '风翮十年商业项目沉淀的金属、胶片颗粒、战损肌理、光学炫光与暗调背景纹理合集，一秒拉开画面廉价感差距。',
      priceLabel: '单买 ¥39.9 / 会员内含',
      unlockTier: 'tier998',
      previewCode: 'ASSET // TEXTURE-MASTER-V1',
      directUrl: '#/solo-company',
    },
    {
      id: 'daily-sref-vault',
      name: '风人院 · 高审美 Midjourney 风格码图鉴库',
      type: '风格码库',
      spec: '每日持续更新 · 附光影参数与对照图',
      summary:
        '拒绝烂大街塑料 AI 感。收录电影级暗调、高级编辑感、东方先锋、3D 材质等实测可用 --sref 风格码。',
      priceLabel: '199 元及以上会员每日推送',
      unlockTier: 'tier199',
      previewCode: '--sref 2849103948 --stylize 350 --v 6.1',
      directUrl: '#/solo-company',
    },
    {
      id: 'cinematic-prompt-json',
      name: '电影感光影 Midjourney 提示词库（JSON 版）',
      type: '提示词库',
      spec: '结构化 JSON + Alpha 提示词公式',
      summary:
        '涵盖商业海报、演唱会概念设定、品牌主视觉的光影、机位、材质结构化提示词词典。',
      priceLabel: '998 / 3999 会员解锁',
      unlockTier: 'tier998',
      previewCode: 'LIGHTING: Volumetric amber rim light, 35mm anamorphic...',
      directUrl: '#/solo-company',
    },
    {
      id: 'solo-company-notion',
      name: '设计师一人公司 Notion 商业管理系统 + 100个爆款选题库',
      type: 'Notion 模板',
      spec: '含 12 周工作法模板 + 私域报价单 SOP',
      summary:
        '从个人商业定位白皮书、倒三角选题排期到客户顾问式报价单的一站式操作系统。',
      priceLabel: '3999 元/年 会员专享',
      unlockTier: 'tier3999',
      previewCode: 'NOTION // SOLO-COMPANY-OS',
      directUrl: '#/solo-company',
    },
  ],
  posts: [
    // —— 1. 设计思维觉醒课（核心体系课章节） ——
    {
      id: 'awakening-01',
      category: 'awakening_course',
      issueNumber: 'MODULE 01 // 觉醒篇',
      date: '2026-11-28',
      title: '《设计思维觉醒课》第一讲：为什么你做了 5 年图，单价还是破不了千？',
      subtitle: '拆解「执行美工」与「高溢价视觉导演」的底层商业认知分水岭。',
      tags: ['设计思维觉醒课', '商业溢价', '审美系统'],
      accessTier: 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 100%)',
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
          type: 'heading',
          text: '二、设计思维觉醒的三步跃迁',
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
      issueNumber: 'MODULE 02 // 溢价篇',
      date: '2026-11-28',
      title: '《设计思维觉醒课》第二讲：高客单价视觉方案的「70/20/5/5」高级感色彩与光影法则',
      subtitle: '源自国际电竞赛事主视觉与大型演唱会现场的工业级审美控场术。',
      tags: ['设计思维觉醒课', '高审美法则', '色彩预算'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #4A6285 100%)',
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
      issueNumber: 'MODULE 03 // 架构篇',
      date: '2026-11-28',
      title: '《设计思维觉醒课》第三讲：Alpha 提示词系统与 50 张商业交付角色一致性闭环',
      subtitle: '从玄学抽卡到稳定产线，建立你自己的「视觉 DNA」与提示词工厂。',
      tags: ['设计思维觉醒课', 'Alpha提示词', '角色一致性'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #1D1E1F 0%, #54423A 100%)',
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
      issueNumber: 'MODULE 04 // 变现篇',
      date: '2026-11-28',
      title: '《设计思维觉醒课》第四讲：黄金圈定位与高溢价报价单 SOP——让客户主动为你买单',
      subtitle: '不做被动比价的乙方，用顾问式诊断把单次设计费提升 3–5 倍。',
      tags: ['设计思维觉醒课', '报价SOP', '一人公司'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #8FA7C7 100%)',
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

    // —— 2. 每日更新课程（Daily Updated Courses · 持续连载） ——
    {
      id: 'daily-course-1128',
      category: 'daily_course',
      issueNumber: 'DAILY LESSON #042',
      date: '2026-11-28',
      title: '【每日更新课 11.28】用 AI + AE-BeatSync 在 15 分钟内做出演唱会级高燃开场视觉短片',
      subtitle: '从静帧风格锁定、图生视频动态延展到音频鼓点自动卡点的全链路实操。',
      tags: ['每日更新课', 'AI视频工作流', 'AE-BeatSync'],
      accessTier: 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 65%, #171819 100%)',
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
          text: '很多同学问：为什么同样用 Runway / 可灵生成视频，别人的看起来像百万级演唱会大屏，自己的看起来像 PPT 轮播？核心差距在于「前期的暗调光影锚定」与「后期的呼吸感节拍卡点」。',
        },
        {
          type: 'bullet_list',
          items: [
            'Step 1：使用今日附赠的高审美风格码生成 4 张统一光影基调的分镜首帧。',
            'Step 2：导入图生视频工具，运动幅度控制在中低档（强调摄像机推进而非画面乱动）。',
            'Step 3：拖入 AE，打开我们的基础工具「AE-BeatSync」，一键识别 BGM 重拍并完成硬切与闪白合成。',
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
      issueNumber: 'DAILY LESSON #041',
      date: '2026-11-27',
      title: '【每日更新课 11.27】高奢香氛与消费品海报：如何用 AI 做出真实玻璃折射与高级金属质感',
      subtitle: '告别 AI 假反光，3 组材质控制词让你的商业提案直接达到大牌电商主图标准。',
      tags: ['每日更新课', '商业海报', '材质光影'],
      accessTier: 'tier199',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #54423A 100%)',
      promptCode:
        'Luxury perfume bottle resting on raw volcanic basalt stone, caustic light refraction through thickamber glass, dramatic chiaroscuro studio lighting, macro photography 85mm --ar 4:5 --sref 1094827561',
      styleRefCode: '--sref 1094827561',
      readMinutes: 8,
      contentBlocks: [
        {
          type: 'heading',
          text: '商业静物溢价的关键：焦散折射（Caustics）与粗糙基底对比',
        },
        {
          type: 'paragraph',
          text: '在做高客单消费品视觉时，光滑的产品主体必须搭配具有自然粗粝感的环境基底（如玄武岩、拉丝暗金属、微湿水泥），才能立刻烘托出产品的精密与昂贵感。',
        },
        {
          type: 'prompt_box',
          text: '高奢静物焦散光影提示词公式：',
          code: 'Luxury perfume bottle resting on raw volcanic basalt stone, caustic light refraction through thick amber glass, dramatic chiaroscuro studio lighting, macro photography 85mm --ar 4:5 --sref 1094827561',
        },
      ],
    },
    {
      id: 'daily-course-1126',
      category: 'daily_course',
      issueNumber: 'DAILY LESSON #040',
      date: '2026-11-26',
      title: '【每日更新课 11.26】电影感人物特写与自媒体高点击封面：3 秒锁住划屏注意力的构图公式',
      subtitle: '一人公司获客必修：如何用高审美视觉封面把笔记/视频点击率提升 200%。',
      tags: ['每日更新课', '自媒体封面', '电影感光影'],
      accessTier: 'tier998',
      coverGradient: 'linear-gradient(135deg, #1D1E1F 0%, #48515B 100%)',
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

    // —— 3. 今日热门选题灵感 & 每日灵感推送（基础钩子 / 一人公司话题区） ——
    {
      id: 'daily-topic-1128',
      category: 'daily_topic',
      issueNumber: 'HOT TOPIC // 11.28 今日必追',
      date: '2026-11-28',
      title: '【今日热门选题灵感】“普通美工 vs AI 视觉导演”同题对比体正在爆火（附今日高审美风格码）',
      subtitle: '小红书 / 视频号近 48 小时高赞视觉话题拆解：用「改稿前后反差」精准吸引高预算甲方。',
      tags: ['今日热点选题', '倒三角选题库', '高审美风格码'],
      accessTier: 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 100%)',
      promptCode:
        'Split screen visual comparison, left side flat dull commercial poster, right side breathtaking cinematic dark-mode 3D key visual with ember rim light and metallic typography --ar 16:9 --sref 5920184729',
      styleRefCode: '--sref 5920184729 --stylize 350',
      readMinutes: 6,
      contentBlocks: [
        {
          type: 'heading',
          text: '🔥 今日热门选题钩子（拿去即拍 / 即发）',
        },
        {
          type: 'paragraph',
          text: '最近两天设计赛道互动率最高的话题不是“教你怎么装插件”，而是**「甲方给的 500 块参考图 vs 我用 AI 审美系统做出的 5000 块交付方案」**。这种选题既展示了你的高审美控场力，又能直接筛选出愿意为品质买单的优质客户！',
        },
        {
          type: 'bullet_list',
          items: [
            '封面标题模板：《当甲方只给了一张白底产品图，看我如何用 AI 做出大牌电影感主视觉》',
            '前三秒黄金钩子：先放原图的廉价痛点，第 2 秒直接硬切暗调高光成片。',
            '私域转化留钩：评论区引导回复「风格码」或「工作流」，自动引入你的私域鱼塘。',
          ],
        },
        {
          type: 'prompt_box',
          text: '🎨 今日社群推送 · 高审美暗调金属风格码 & 提示词：',
          code: ' Avant-garde dark editorial key visual, brushed titanium sculpture with molten orange light seams, dramatic shadow play, ultra-clean negative space --ar 3:4 --sref 5920184729 --stylize 350',
        },
      ],
    },
    {
      id: 'daily-topic-1127',
      category: 'daily_topic',
      issueNumber: 'HOT TOPIC // 11.27 选题灵感',
      date: '2026-11-27',
      title: '【今日热门选题灵感】年底品牌发布会与演出旺季：如何发一条「舞台大屏概念视觉」拿高客单询盘',
      subtitle: '成交型选题拆解：瞄准年底年会、音乐节与品牌发布会预算的高溢价切入点。',
      tags: ['成交型选题', '舞台视觉', '每日提示词'],
      accessTier: 'tier199',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #4A6285 100%)',
      promptCode:
        'Panoramic curved LED stage screen visual, cybernetic东方神话 totem emerging from золотой ember particles, stadium atmosphere --ar 21:9 --sref 7738291045',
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
        {
          type: 'prompt_box',
          text: '今日 21:9 舞台大屏高审美提示词 & 风格码：',
          code: 'Panoramic curved LED stage screen visual, neo-oriental monolithic totem emerging from glowing ember particles, deep obsidian background, stadium volumetric lighting --ar 21:9 --sref 7738291045',
        },
      ],
    },
  ],
};

const LOCAL_CMS_STORAGE_KEY = 'windwings_fengrenyuan_cms_v2';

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
    label: '免费公开钩子',
    colorClass: 'bg-[#D1F48C] text-[#273416] border-[#7CB518]/30 font-semibold',
  },
  tier199: {
    label: '¥199 会员解锁',
    colorClass: 'bg-[#C3DBFF] text-[#0A0D27] border-[#5B8DEF]/30 font-semibold',
  },
  tier998: {
    label: '¥998/年 全课通',
    colorClass: 'bg-[#FFB8FC] text-[#9A0103] border-[#9A0103]/20 font-semibold',
  },
  tier3999: {
    label: '¥3999/年 合伙人专享',
    colorClass: 'bg-[#FFFA64] text-[#441F16] border-[#441F16]/25 font-semibold',
  },
};

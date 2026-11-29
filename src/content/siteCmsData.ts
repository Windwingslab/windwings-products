export type AccessTier = 'free' | 'starter' | 'pro' | 'vip';

const LEGACY_TIER_MAP: Record<string, AccessTier> = {
  free: 'free',
  starter: 'starter',
  pro: 'pro',
  vip: 'vip',
  tier199: 'starter',
  tier268: 'starter',
  tier998: 'pro',
  tier698: 'pro',
  tier3999: 'vip',
  tier3980: 'vip',
};

export function normalizeTierId(raw?: string): AccessTier {
  return LEGACY_TIER_MAP[String(raw || 'free')] || 'free';
}

export interface ContentBlock {
  type: 'paragraph' | 'heading' | 'quote' | 'prompt_box' | 'image' | 'bullet_list' | 'video';
  text?: string;
  items?: string[];
  code?: string;
  imageUrl?: string;
  assetId?: string;
  videoUrl?: string;
  posterUrl?: string;
  durationSec?: number;
  ticketExpiresAt?: string;
  caption?: string;
}

export interface ArticlePost {
  id: string;
  category: 'daily_topic' | 'daily_course' | 'awakening_course' | 'daily_prompt';
  seriesId?: string;
  issueNumber: string;
  date: string;
  title: string;
  subtitle: string;
  tags: string[];
  accessTier: AccessTier;
  coverGradient: string;
  coverImage?: string;
  coverAssetId?: string;
  promptCode?: string;
  styleRefCode?: string;
  videoAssetId?: string;
  videoUrl?: string;
  videoDuration?: number;
  videoTicketExpiresAt?: string;
  readMinutes: number;
  previewBlockCount?: number;
  status?: 'published' | 'draft';
  locked?: boolean;
  hasVideo?: boolean;
  hiddenBlockCount?: number;
  hasProtectedPrompt?: boolean;
  contentBlocks: ContentBlock[];
}

export interface CourseSeriesItem {
  id: string;
  title: string;
  badge: string;
  subtitle: string;
  defaultTier: AccessTier;
  accent?: 'pink' | 'blue' | 'green' | 'yellow';
}

export interface PaymentConfig {
  wecomContact: string;
  wecomQrImage: string;
  payQrImage: string;
  instructions: string;
}

export interface CommunityGroupConfig {
  title: string;
  subtitle: string;
  wecomId: string;
  qrImage: string;
  instructions: string;
}

export interface CommunityConfig {
  starter: CommunityGroupConfig;
  vip: CommunityGroupConfig;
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
  version?: string;
  changelog?: string;
  downloadUrl?: string;
  downloadAssetId?: string;
  maxDevices?: number;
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
  deliveryType?: 'oss_file' | 'netdisk' | 'notion';
  deliveryUrl?: string;
  deliveryPasscode?: string;
  deliveryNote?: string;
}

export interface MembershipTier {
  id: 'starter' | 'pro' | 'vip';
  name: string;
  badge: string;
  price: string;
  originalPrice?: string;
  promoBadge?: string;
  period: string;
  billingType: 'yearly' | '3year' | 'lifetime';
  tagline: string;
  featured: boolean;
  ctaText: string;
  purchaseUrl: string;
  highlights: string[];
}

export interface LegalDoc {
  title: string;
  updatedAt: string;
  sections: { heading: string; body: string }[];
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
      comparison: { feature: string; starter: string; pro: string; vip: string }[];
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
  courseSeries: CourseSeriesItem[];
  paymentConfig: PaymentConfig;
  communityConfig?: CommunityConfig;
  tools: ToolItem[];
  assets: AssetItem[];
  legalDocs: {
    terms: LegalDoc;
    privacy: LegalDoc;
    refund: LegalDoc;
  };
  posts: ArticlePost[];
}

const G = (name: string) => `./visuals/gen/${name}.jpg`;

export const DEFAULT_LEGAL_DOCS: SiteCmsDatabase['legalDocs'] = {
  terms: {
    title: '风人院 · 用户服务协议',
    updatedAt: '2026-11-28',
    sections: [
      {
        heading: '一、服务主体与说明',
        body: '本网站“个人风人院”（下称“风人院”）由北京风翮文化传媒有限公司（主理人：季鹏 / 风翮）运营，为设计师与 AI 创作者提供在线课程（图文/视频）、自研效率工具与插件授权、素材资产及每日选题灵感服务。',
      },
      {
        heading: '二、账号与单人使用规范（反倒卖 / 反扒站）',
        body: '会员账号仅限本人学习与商业实践使用，严禁将账号出借、共享、转售，严禁使用爬虫、抓包工具、自动化脚本批量拉取本站付费图文、提示词、风格码、素材或录屏倒卖课程视频。系统对异常高频访问自动触发风控拦截并记录水印溯源日志，一经查实盗版或恶意扒取（“敌台”行为），风人院有权立即永久冻结账号、停止服务且不予退款，并保留依法追究侵权责任的权利。',
      },
      {
        heading: '三、会员档位与活动调价说明',
        body: '各档位会员（年费创作者会员、3年全课通会员、风哥私域黑金 VIP）权益以购买当时价格页公示为准。平台可根据运营节奏推出限时活动价、早鸟价或调整后续新购定价，已成功购买用户的当期有效权益不受后续调价影响。',
      },
      {
        heading: '四、知识产权声明',
        body: '本站原创课程文字、教学视频、提示词体系、自研工具软件代码及视觉素材均受著作权法保护。会员可将所学方法与生成的合规作品用于个人商业接单，但不得直接复制、搬运、二次售卖本站课程原稿、教学视频或自研软件安装包（黑金 VIP 另有书面分销授权的指定新品除外）。',
      },
    ],
  },
  privacy: {
    title: '风人院 · 隐私政策',
    updatedAt: '2026-11-28',
    sections: [
      {
        heading: '一、我们收集哪些信息',
        body: '为完成注册登录、会员开通、支付对账与防盗版安全风控，我们仅收集必要信息：手机号、昵称、订单与支付状态、访问来源（UTM）以及付费内容解锁日志（时间、IP、设备标识、所解锁内容 ID）。',
      },
      {
        heading: '二、信息用途与动态水印说明',
        body: '您的脱敏手机号与账号编号会用于付费图文与课程视频的动态防泄密水印显示，并在发生异常高频访问或售后纠纷时用于核验数字化商品交付记录。',
      },
      {
        heading: '三、数据存储与安全保护',
        body: '中国大陆用户的核心业务与账号数据存储于阿里云境内受保护服务器，海外静态加速节点经由 Cloudflare 分发。登录凭证采用 HttpOnly 加密签名 Cookie 传输，所有密码经不可逆加盐哈希存储。我们不会向无关第三方出售您的个人信息。',
      },
      {
        heading: '四、联系与注销',
        body: '如需查询、更正或注销账号，请通过页面底部邮箱（Jp404685320@gmail.com）或企业微信（windwingslab）联系我们处理。',
      },
    ],
  },
  refund: {
    title: '虚拟商品「防白嫖」交付与退款规则',
    updatedAt: '2026-11-28',
    sections: [
      {
        heading: '一、法律依据（数字化商品属性）',
        body: '依据《中华人民共和国消费者权益保护法》第二十五条规定，在线下载或者消费者拆封的音像制品、计算机软件等数字化商品，以及其他根据商品性质并经消费者在购买时确认不宜退货的商品，不适用七日无理由退货。风人院全站会员、课程、提示词、风格码与工具软件均属于可即时交付的虚拟数字化商品。',
      },
      {
        heading: '二、严格「零消费」保护期可退（防误购）',
        body: '我们同样保障真诚用户的误购权益：自付款成功起 7 天（168 小时）内，若服务端审计日志核验您的订单同时满足以下全部 5 项「零消费」条件，可联系客服申请 100% 全额退款：\n1. 已解锁付费图文/课程篇数 = 0；\n2. 付费课程视频播放记录 = 0 秒；\n3. 付费提示词 / 风格码复制或素材下载次数 = 0；\n4. 自研工具授权码 / 安装包领取次数 = 0；\n5. 尚未核销或加入专属微信/私域社群。',
      },
      {
        heading: '三、一旦触发消费交付，不支持无理由退款（防白嫖 / 防敌台）',
        body: '当您首次点击解锁任意一篇付费图文、播放付费教学视频、复制随文付费提示词/风格码、领取工具授权或加入私域社群时，系统会弹出「二次确认消费交付」提示。您点击确认后，服务端将自动写入带有时间戳与 IP 的交付存证，该订单立即转为「已消费交付」状态。此后不再受理无理由退款、部分退款或“看完/下完不满意”等白嫖型退款申请。',
      },
      {
        heading: '四、黑金 VIP 私域陪跑特殊约定',
        body: '黑金 VIP（私域会员）包含风哥私人社群席位、独立软件赠送与自媒体 1v1 陪跑资源。入群或领取任意独立软件授权后即视为核心席位已交付占用，不支持退款。如遇平台自身系统故障导致无法正常访问超过 48 小时，我们将按停服时长双倍顺延有效期。',
      },
    ],
  },
};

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
      secondaryCta: { label: '进入课程专区', href: '#/courses' },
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
        { tag: '课程体系', title: '觉醒课 × 每日更新课', desc: '底层审美体系 + 视频实操连载', image: './visuals/en-cover.jpg', href: '#/courses' },
        { tag: '产品工具', title: '自研 AI / AE 工具', desc: '年费会员解锁 3 款基础工具', image: G('tool-promptatlas'), href: '#/tools' },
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
        { title: '出图靠运气的 AI 创作者', pain: '提示词时灵时不灵，做不出整套一致的交付。', outcome: '搭起可复用的 AI 视觉产线', path: '3年全课通会员', image: G('course-alpha-consistency') },
        { title: '有审美没流量的手艺人', pain: '作品不错，却不知道每天该发什么。', outcome: '每日选题 + 高审美封面带来客户', path: '年费创作者会员', image: './visuals/xuliang-detail.jpg' },
        { title: '准备做一人公司的操盘手', pain: '一个人精力有限，缺执行监督和合作圈。', outcome: '风哥亲自监督 + 自媒体陪跑 + 项目资源', path: '风哥私域 · 黑金 VIP', image: G('asset-notion') },
      ],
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
          a: '《设计思维觉醒课》是体系课，解决“凭什么卖得贵”；《每日更新课》是图文与加密视频连载专栏，解决“最新的效果今天怎么做”。',
        },
        {
          q: '会员支持退款吗？',
          a: '会员属于数字化虚拟商品。付款后 7 天内若保持“零消费”（未解锁付费正文、未播放付费视频、未复制提示词/下载素材、未领工具授权、未入群），支持全额退款；首次解锁付费内容前会有二次确认提示，确认交付后不支持无理由退款。详见页脚《退款规则》。',
        },
        {
          q: '付款后多久开通？',
          a: '支持微信支付自动秒开；过渡期如通过企业微信付款，发送订单号给风哥企业微信核对后即可开通。',
        },
      ],
    },
  },
  closing: {
    title: '让审美，替你赚钱',
    subtitle: '从今天的一条选题、一节微课，或一款工具开始。',
    primaryCta: { label: '免费注册', href: '#/login' },
    secondaryCta: { label: '了解会员权益', href: '#/pricing' },
    promptText: '不知道从哪开始？',
    promptLink: { label: '先领今日免费选题 →', href: '#/solo-company' },
  },
  pages: {
    courses: { eyebrow: '课程专区', title: '觉醒课 × 每日更新课', subtitle: '体系课打底，每日图文与加密视频课持续更新。' },
    tools: { eyebrow: '工具与素材', title: '自研工具 × 素材资产', subtitle: '风翮团队自用的工具和素材，会员中心一键领取正版授权。' },
    solo: { eyebrow: '一人公司', title: '今日热门选题灵感', subtitle: '每天一条选题、一组风格码，拿去就能发。' },
    pricing: {
      eyebrow: '会员方案',
      title: '选择你的增长档位',
      subtitle: '价格与活动随时可在后台灵活调整，按需选择最适合你的节奏。',
      comparison: [
        { feature: '当前价格', starter: '¥268 / 年', pro: '¥698 / 3年', vip: '¥3,980 / 年' },
        { feature: '3 款基础自研工具（PromptAtlas / TopicAgent / AE-BeatSync）', starter: '✓', pro: '✓', vip: '✓' },
        { feature: '每日热点选题资讯与社群资源', starter: '✓', pro: '✓', vip: '✓' },
        { feature: '每日高审美提示词与 Midjourney 风格码', starter: '✓', pro: '✓', vip: '✓' },
        { feature: '《设计思维觉醒课》全套（图文 + 视频）', starter: '部分章节', pro: '✓ 3年畅看', vip: '✓' },
        { feature: '《AI 高级图像课》与商业交付课', starter: '—', pro: '✓ 3年畅看', vip: '✓' },
        { feature: '《每日更新实操课》全站连载', starter: '部分', pro: '✓ 3年畅看', vip: '✓' },
        { feature: '定期的私人社群（黑金私域闭门交流）', starter: '—', pro: '—', vip: '✓' },
        { feature: '定期的软件更新 + 赠送风哥开发的全部独立软件', starter: '基础 3 款', pro: '基础 3 款', vip: '✓ 全套赠送+更新' },
        { feature: '风哥亲自监督 + 手把手带你一起做自媒体', starter: '—', pro: '—', vip: '✓' },
        { feature: '项目资源分享 & 新产品优先体验/分销权', starter: '—', pro: '—', vip: '✓' },
      ],
      faq: [
        { q: '268 年费、698 三年全课通和 3980 黑金 VIP 怎么选？', a: '想先用工具和每日选题跑起来：选 ¥268/年。想系统学完风人院全部课程并在 3 年内持续追更：选 ¥698 三年全课通会员。想进风哥私域圈子、拿全套独立软件、手把手做自媒体和对接项目资源：选 ¥3,980 黑金 VIP。' },
        { q: '为什么有活动划线价？价格后面会涨吗？', a: '平台会根据课程与软件更新节奏举办限时活动（例如原价 ¥698 活动期特惠 ¥268），后台实时调整，早买早锁定当期权益。' },
        { q: '虚拟商品退款规则是什么？', a: '7 天内保持「零消费」（未解锁付费正文/视频/提示词/工具授权/未入群）可全额退；一旦在二次确认后解锁任意付费内容，即视为数字商品交付完成，不再支持无理由退款。详见《虚拟商品防白嫖与退款规则》。' },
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
      '这里放的，是我自己在用、验证过的方法、课程和独立软件。',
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
      { period: '2023 至今 · 创业', org: '风翮设计实验室', role: '主理人', desc: '主业演唱会与现场视觉，同时做 AI 工作流、课程与独立软件。' },
    ],
  },
  footer: {
    description: '由季鹏（风翮）主理。用 AI 放大审美，把手艺做成一人公司。',
    email: 'Jp404685320@gmail.com',
    wechat: 'windwingslab',
    copyright: '风人院 · 北京风翮文化传媒有限公司',
  },
};

/**
 * 安全声明：静态前端种子绝对不包含任何付费文章正文、付费提示词、风格码或付费视频地址！
 * 所有付费内容仅保存在后端加密数据库，由服务端鉴权校验后动态下发。
 */
export const DEFAULT_COURSE_SERIES: CourseSeriesItem[] = [
  {
    id: 'awakening',
    title: '《设计思维觉醒课》',
    badge: 'COURSE 01 · 核心体系课',
    subtitle: '从执行美工升级为视觉导演：底层审美框架、色彩光影体系与高溢价报价逻辑。',
    defaultTier: 'pro',
    accent: 'pink',
  },
  {
    id: 'ai-advanced',
    title: '《AI 高级图像课》',
    badge: 'COURSE 02 · 商业交付体系',
    subtitle: '把 AI 从抽卡变成稳定商业产线：一致性控制、材质光影精修与成片交付工作流。',
    defaultTier: 'pro',
    accent: 'blue',
  },
];

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  wecomContact: 'windwingslab',
  wecomQrImage: '',
  payQrImage: '',
  instructions: '请扫码付款或添加风哥企业微信（windwingslab），复制订单号并填写你的微信号备注提交，核对付款后立即开通对应会员权益。',
};

export const DEFAULT_COMMUNITY_CONFIG: CommunityConfig = {
  starter: {
    title: '每日选题与高审美灵感社群',
    subtitle: '年费会员（¥268）及以上专享 · 每日热点选题资讯与风格码交流',
    wecomId: 'windwingslab',
    qrImage: '',
    instructions: '扫码添加风哥企业微信或备注「风人院年费 + 注册手机号」，核验后拉入每日选题与风格码交流群。',
  },
  vip: {
    title: '风哥私域 · 黑金 VIP 闭门群',
    subtitle: '黑金 VIP（¥3,980）专享 · 亲自监督打卡、自媒体陪跑、商业项目资源与独立软件优先体验',
    wecomId: 'windwingslab',
    qrImage: '',
    instructions: '添加风哥专属企业微信并备注「黑金 VIP + 注册手机号」，1 对 1 建档拉入闭门群并对接独立软件与项目资源。',
  },
};

export const INITIAL_CMS_DB: SiteCmsDatabase = {
  schemaVersion: 6,
  updatedAt: '2026-11-30',
  site: DEFAULT_SITE,
  legalDocs: DEFAULT_LEGAL_DOCS,
  courseSeries: DEFAULT_COURSE_SERIES,
  paymentConfig: DEFAULT_PAYMENT_CONFIG,
  communityConfig: DEFAULT_COMMUNITY_CONFIG,
  membershipTiers: [
    {
      id: 'starter',
      name: '年费创作者会员',
      badge: 'TIER 01 · 虚拟年费',
      price: '268',
      originalPrice: '698',
      promoBadge: '限时特惠',
      period: '元 / 年',
      billingType: 'yearly',
      tagline: '3 款基础工具 + 每日热点选题与高审美风格码',
      featured: false,
      ctaText: '立即开通 ¥268/年',
      purchaseUrl: 'TODO',
      highlights: [
        '解锁 3 个基础自研工具（PromptAtlas / TopicAgent / AE-BeatSync）',
        '加入每日社群，获取热点选题资讯',
        '每日推送高审美提示词及 Midjourney 风格码',
        '解锁部分精选课程权限（年费有效期内畅看）',
      ],
    },
    {
      id: 'pro',
      name: '3年全课通会员',
      badge: 'TIER 02 · 3年全课程',
      price: '698',
      originalPrice: '1298',
      promoBadge: '3年畅学',
      period: '元 / 3年',
      billingType: '3year',
      tagline: '一次开通，3 年解锁风人院所有图文与视频课程权限',
      featured: true,
      ctaText: '开通 ¥698 三年全课通',
      purchaseUrl: 'TODO',
      highlights: [
        '《设计思维觉醒课》全部章节（含高清加密视频，3 年有效期）',
        '《AI 高级图像课》与商业交付体系课完整权限',
        '《每日更新实操课》全站连载 3 年持续畅看',
        '包含年费会员全部基础工具与每日灵感资源',
      ],
    },
    {
      id: 'vip',
      name: '风哥私域 · 黑金 VIP',
      badge: 'TIER 03 · 黑金私域',
      price: '3980',
      originalPrice: '',
      promoBadge: '风哥亲自监督',
      period: '元 / 年',
      billingType: 'yearly',
      tagline: '加入风哥私域会员，手把手陪跑自媒体与一人公司',
      featured: false,
      ctaText: '加入黑金 VIP ¥3,980',
      purchaseUrl: 'TODO',
      highlights: [
        '风哥亲自监督打卡成长 + 定期的私人社群闭门交流',
        '定期的软件更新：持续迭代升级，优先使用',
        '赠送风哥开发的全部独立软件及正版授权',
        '手把手带你一起做自媒体（定位、选题、封面、转化）',
        '项目资源分享：商业项目合作机会与优质需求对接',
        '解锁全站所有课程、功能与新品优先体验/分销权',
      ],
    },
  ],
  tools: [
    {
      id: 'prompt-atlas',
      shortTitle: 'PromptAtlas 视觉中枢',
      name: 'PromptAtlas 提示词与风格码中枢',
      englishName: 'PROMPT ATLAS',
      badge: '年费解锁 · 基础 #1',
      category: 'AI 效率工具',
      summary: '在本地管理提示词、风格码和参考图，一键组合你的视觉 DNA。',
      coverImage: G('tool-promptatlas'),
      features: ['管理提示词、风格码与参考图', '一键复制结构化提示词', 'Mac / Windows 双端'],
      unlockTier: 'starter',
      unlockLabel: '年费会员及以上',
      directUrl: '#/me',
      isBaseThree: true,
    },
    {
      id: 'topic-agent',
      shortTitle: 'TopicAgent 选题助手',
      name: 'TopicAgent 选题验证 Agent',
      englishName: 'TOPIC AGENT',
      badge: '年费解锁 · 基础 #2',
      category: 'AI 效率工具',
      summary: '按倒三角选题法拆解流量型、信任型、成交型选题。',
      coverImage: G('tool-topicagent'),
      features: ['拆解选题结构', '生成封面文案与开头钩子', '对接每日选题灵感库'],
      unlockTier: 'starter',
      unlockLabel: '年费会员及以上',
      directUrl: '#/me',
      isBaseThree: true,
    },
    {
      id: 'ae-beatsync',
      shortTitle: 'AE-BeatSync 节拍插件',
      name: 'AE-BeatSync 音乐节拍同步插件',
      englishName: 'AE BEATSYNC',
      badge: '年费解锁 · 基础 #3',
      category: 'AE 视觉插件',
      summary: '识别音频鼓点，在 AE 里一键生成卡点标记和关键帧。',
      coverImage: G('tool-beatsync'),
      features: ['自动识别鼓点', '一键生成卡点标记', '内置现场视觉卡点预设'],
      unlockTier: 'starter',
      unlockLabel: '年费会员及以上',
      directUrl: '#/me',
      isBaseThree: true,
    },
    {
      id: 'deep-dive',
      shortTitle: 'DeepDive 拆解台',
      name: 'DeepDive 视觉深度拆解台',
      englishName: 'DEEP DIVE',
      badge: '黑金 VIP 赠送',
      category: '工作台系统',
      summary: '把参考作品拆成结构化知识卡片，沉淀你的审美库。',
      coverImage: G('tool-deepdive'),
      features: ['构图 / 光影 / 色彩多维拆解', '与课程知识库联动'],
      unlockTier: 'vip',
      unlockLabel: '黑金 VIP 专享赠送',
      directUrl: '#/pricing',
      isBaseThree: false,
    },
    {
      id: 'ae-orbit-depth',
      shortTitle: 'AE 空间阵列套装',
      name: 'AE-OrbitArray & DepthShuttle',
      englishName: 'AE ORBIT & DEPTH',
      badge: '黑金 VIP 赠送',
      category: 'AE 视觉插件',
      summary: '在 AE 里快速搭三维环绕阵列和纵深穿梭镜头。',
      coverImage: G('tool-ae-orbit'),
      features: ['三维环形阵列', '纵深穿梭镜头路径', 'ScriptHub 统一管理'],
      unlockTier: 'vip',
      unlockLabel: '黑金 VIP 专享赠送',
      directUrl: '#/pricing',
      isBaseThree: false,
    },
    {
      id: 'cf-hud-studio',
      shortTitle: 'HUD Studio',
      name: 'HUD Studio 科技界面生成器',
      englishName: 'HUD STUDIO',
      badge: '黑金 VIP 赠送',
      category: '工作台系统',
      summary: '参数化生成赛事包装和舞台大屏用的 HUD / FUI 图形。',
      coverImage: G('tool-hud'),
      features: ['参数化调节刻度、雷达与数据流', '黑金 VIP 享赠送、持续更新与分销权'],
      unlockTier: 'vip',
      unlockLabel: '黑金 VIP 专享赠送',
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
      priceLabel: '3年全课通 / 黑金 VIP 含',
      unlockTier: 'pro',
      previewCode: 'TEXTURE-MASTER',
      directUrl: '#/me',
      deliveryType: 'netdisk',
      deliveryUrl: '',
      deliveryPasscode: '',
      deliveryNote: '开通 3年全课通或黑金 VIP 后在会员中心一键领取下载。',
    },
    {
      id: 'daily-sref-vault',
      shortTitle: '风格码图鉴库',
      name: '高审美风格码图鉴库',
      type: '风格码库',
      spec: '持续更新',
      summary: '按风格整理的 Midjourney 风格码，附对照图。',
      coverImage: G('asset-sref'),
      priceLabel: '年费会员及以上含',
      unlockTier: 'starter',
      previewCode: '',
      directUrl: '#/me',
      deliveryType: 'notion',
      deliveryUrl: '',
      deliveryPasscode: '',
      deliveryNote: '会员中心领取在线风格码图鉴库访问入口。',
    },
    {
      id: 'cinematic-prompt-json',
      shortTitle: '光影提示词库',
      name: '电影感光影提示词库',
      type: '提示词库',
      spec: '结构化 JSON',
      summary: '商业海报、舞台概念、品牌主视觉的光影与机位提示词。',
      coverImage: G('asset-prompt-json'),
      priceLabel: '3年全课通 / 黑金 VIP 含',
      unlockTier: 'pro',
      previewCode: 'Volumetric amber rim light, 35mm anamorphic',
      directUrl: '#/me',
      deliveryType: 'netdisk',
      deliveryUrl: '',
      deliveryPasscode: '',
      deliveryNote: '含结构化 JSON 词典，可直接导入 PromptAtlas 使用。',
    },
    {
      id: 'solo-company-notion',
      shortTitle: '一人公司 Notion 模板',
      name: '一人公司 Notion 管理系统',
      type: 'Notion 模板',
      spec: '含 12 周工作法模板',
      summary: '商业定位、选题排期到报价单的一站式模板。',
      coverImage: G('asset-notion'),
      priceLabel: '黑金 VIP 专享',
      unlockTier: 'vip',
      previewCode: 'NOTION · SOLO-COMPANY-OS',
      directUrl: '#/me',
      deliveryType: 'notion',
      deliveryUrl: '',
      deliveryPasscode: '',
      deliveryNote: '黑金 VIP 专享，一键复制到自己的 Notion 工作区。',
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
      locked: false,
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
      accessTier: 'pro',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #4A6285 100%)',
      coverImage: './visuals/xuliang-cover.jpg',
      readMinutes: 18,
      locked: true,
      hiddenBlockCount: 3,
      hasProtectedPrompt: true,
      contentBlocks: [{ type: 'heading', text: '为什么很多 AI 出图一看就廉价？' }],
    },
    {
      id: 'awakening-03',
      category: 'awakening_course',
      issueNumber: 'MODULE 03 · 架构篇',
      date: '2026-11-28',
      title: '结构化提示词与角色一致性',
      subtitle: '从抽卡到稳定产线，建立你的视觉 DNA。',
      tags: ['设计思维觉醒课', '提示词'],
      accessTier: 'pro',
      coverGradient: 'linear-gradient(135deg, #1D1E1F 0%, #54423A 100%)',
      coverImage: G('course-alpha-consistency'),
      readMinutes: 25,
      locked: true,
      hiddenBlockCount: 2,
      hasProtectedPrompt: true,
      contentBlocks: [{ type: 'heading', text: '客户要的不是一张神图，是一整套可控的交付' }],
    },
    {
      id: 'awakening-04',
      category: 'awakening_course',
      issueNumber: 'MODULE 04 · 变现篇',
      date: '2026-11-28',
      title: '定位与三档报价法',
      subtitle: '不做被动比价的乙方，用顾问式诊断报价。',
      tags: ['设计思维觉醒课', '报价'],
      accessTier: 'pro',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #8FA7C7 100%)',
      coverImage: G('course-pricing'),
      readMinutes: 20,
      locked: true,
      hiddenBlockCount: 2,
      contentBlocks: [{ type: 'heading', text: '三档锚定报价法' }],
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
      locked: false,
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
      accessTier: 'starter',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #54423A 100%)',
      coverImage: G('course-glass-perfume'),
      readMinutes: 8,
      locked: true,
      hiddenBlockCount: 2,
      hasProtectedPrompt: true,
      contentBlocks: [{ type: 'heading', text: '关键：焦散折射 + 粗糙基底' }],
    },
    {
      id: 'daily-course-1126',
      category: 'daily_course',
      issueNumber: 'DAILY · 11.26',
      date: '2026-11-26',
      title: '电影感自媒体封面公式',
      subtitle: '暗底、轮廓光、大字留白。',
      tags: ['每日更新课', '封面'],
      accessTier: 'pro',
      coverGradient: 'linear-gradient(135deg, #1D1E1F 0%, #48515B 100%)',
      coverImage: G('course-cover-portrait'),
      readMinutes: 11,
      locked: true,
      hiddenBlockCount: 2,
      hasProtectedPrompt: true,
      contentBlocks: [{ type: 'heading', text: '封面决定了大部分点击' }],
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
      locked: false,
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
      accessTier: 'starter',
      coverGradient: 'linear-gradient(135deg, #171819 0%, #4A6285 100%)',
      coverImage: './visuals/en-detail-1.jpg',
      readMinutes: 7,
      locked: true,
      hiddenBlockCount: 2,
      hasProtectedPrompt: true,
      contentBlocks: [{ type: 'heading', text: '为什么年底要发宽幅舞台图？' }],
    },
  ],
};

// —— Storage: published (backend API or remote JSON) vs. draft (admin local) ——
const DRAFT_KEY = 'fry_cms_draft_v5';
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
  const merged = deepMerge(INITIAL_CMS_DB, raw);
  // Migrate legacy tier IDs cleanly if an older snapshot is imported
  merged.membershipTiers = (merged.membershipTiers || INITIAL_CMS_DB.membershipTiers).map((t) => ({
    ...t,
    id: (normalizeTierId(t.id) === 'free' ? 'starter' : normalizeTierId(t.id)) as MembershipTier['id'],
    billingType: t.billingType || (t.period?.includes('3年') ? '3year' : t.period?.includes('永久') ? 'lifetime' : 'yearly'),
  }));
  merged.tools = (merged.tools || INITIAL_CMS_DB.tools).map((t) => ({
    ...t,
    unlockTier: normalizeTierId(t.unlockTier),
  }));
  merged.assets = (merged.assets || INITIAL_CMS_DB.assets).map((a) => ({
    ...a,
    unlockTier: normalizeTierId(a.unlockTier),
  }));
  merged.courseSeries = Array.isArray(merged.courseSeries) && merged.courseSeries.length ? merged.courseSeries : DEFAULT_COURSE_SERIES;
  merged.paymentConfig = { ...DEFAULT_PAYMENT_CONFIG, ...(merged.paymentConfig || {}) };
  merged.communityConfig = {
    starter: { ...DEFAULT_COMMUNITY_CONFIG.starter, ...(merged.communityConfig?.starter || {}) },
    vip: { ...DEFAULT_COMMUNITY_CONFIG.vip, ...(merged.communityConfig?.vip || {}) },
  };
  merged.posts = (merged.posts || INITIAL_CMS_DB.posts).map((p) => ({
    ...p,
    accessTier: normalizeTierId(p.accessTier),
    seriesId: p.seriesId || (p.category === 'awakening_course' ? 'awakening' : undefined),
  }));
  if (merged.site?.pages?.pricing?.comparison) {
    merged.site.pages.pricing.comparison = merged.site.pages.pricing.comparison.map((row: Record<string, string>) => ({
      feature: row.feature || '',
      starter: row.starter ?? row.t199 ?? '',
      pro: row.pro ?? row.t998 ?? '',
      vip: row.vip ?? row.t3999 ?? '',
    }));
  }
  return merged;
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
    alert('草稿保存失败：本地浏览器缓存已满，请连接后端媒体库上传音视频与大图。');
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
    const raw = await res.json();
    const db = normalizeDb(raw);
    // 防御性兜底：静态 JSON 加载后再次确保不包含未鉴权的付费正文
    db.posts = db.posts.map((p) =>
      p.accessTier === 'free'
        ? p
        : {
            ...p,
            promptCode: undefined,
            styleRefCode: undefined,
            videoUrl: undefined,
            videoAssetId: undefined,
            locked: true,
            contentBlocks: p.contentBlocks.slice(0, 1).filter((b) => b.type !== 'prompt_box' && b.type !== 'video'),
          }
    );
    return db;
  } catch {
    return null;
  }
}

export const TIER_RANK: Record<AccessTier, number> = { free: 0, starter: 1, pro: 2, vip: 3 };

export const TIER_LABELS: Record<AccessTier, { label: string; colorClass: string }> = {
  free: { label: '免费', colorClass: 'bg-[#D1F48C] text-[#273416] border-[#7CB518]/30 font-bold' },
  starter: { label: '年费会员', colorClass: 'bg-[#C3DBFF] text-[#0A0D27] border-[#5B8DEF]/30 font-bold' },
  pro: { label: '3年全课通', colorClass: 'bg-[#FFB8FC] text-[#9A0103] border-[#9A0103]/20 font-bold' },
  vip: { label: '黑金 VIP', colorClass: 'bg-[#FFFA64] text-[#441F16] border-[#441F16]/25 font-bold' },
};

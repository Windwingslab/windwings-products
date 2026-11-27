# 风翮个人产品站（windwings-products / 首页「风人院」）

承载季鹏（风翮 / Windwings）个人数字产品、课程、风人院社群与个人介绍。**与公司官网仓库（`Windwingslab/windwings-website`）完全独立维护**。

## 1. 技术栈与路由
- **技术栈**：Vite 6 + React 18 + TypeScript + Tailwind CSS 3 + Lucide React
- **Vite Base**：`/windwings-products/`（已预配 `.github/workflows/deploy.yml` 自动部署 GitHub Pages）
- **Hash 路由**：
  - `#/`：首页（首屏 + 信任背书 + 产品矩阵 + 价值范式对比 + 页尾 CTA）
  - `#/products/:slug`：产品详情页（痛点诊断 + 方案大纲 + 交付物与赠品 + 适合人群 + 待拍板清单）
  - `#/about`：关于我（个人肖像占位 + 230 字自述 + 十年视觉履历 + 公司官网跳转桥接）

## 2. 数据驱动与拍板审阅台
- **唯一产品数据源**：根目录 [`products.json`](./products.json)（价格严格取自 Notion 产品中心 `collection://258c5dc0-2fac-8094-b638-000b69157492`）。
- **审阅模式（Owner Review Dock）**：
  - 顶栏右侧点击「审阅模式」可实时切换首屏标题 A/B 方案、唯一主转化按钮、是否预览未上架产品（`listed: false`），并高亮所有 `TODO` 与 `【待确认】` 事项。
  - 关闭「审阅模式」即可预览面向访客的纯净版视觉界面。

---
name: jeffy-design
slug: jeffy-design
displayName: Jeffy Design
version: 1.0.0
summary: 轻量级 AI 视觉设计系统：用 5 套顶级品牌风格与 14 类专业图表，一键生成可验收、可导出的汇报 PPT、高清海报与交互原型。
description: 轻量级生成式视觉设计系统，覆盖 PPT 汇报、高清海报/信息图与可交互产品原型三大媒介，内置数据图表（桑基/柱折双轴/瀑布/热力/漏斗/气泡/雷达等 14 类）、架构图、泳道流程图与决策矩阵规范，提供 Apple / Huawei / McKinsey / Anthropic / Linear 五套生成语法风格、确定性视觉体检（inspect.mjs）与 PNG/PDF 矢量导出（export.mjs）。当用户要求制作 HTML 演示文稿、经营/战略汇报页、高清海报/长图、可交互产品原型或高颜值数据可视化时使用。不负责原生可编辑 .pptx 模板填充（交 ppt-master）或手绘 Excalidraw 草图。
tags:
  - design-system
  - ppt
  - poster
  - prototype
  - data-visualization
license: MIT
homepage: https://github.com/jeffy-Peng/jeffy-skills
iconUrl: https://raw.githubusercontent.com/jeffy-Peng/jeffy-skills/main/jeffy-design/assets/icon.png
---

# Jeffy Design · 轻量级生成式视觉设计系统

> **三层正交解耦**：`modes/`（媒介画布与工作流） × `designs/`（单模式生成语法风格） × `patterns/`（轻量语义红线与模式卡片）。**严格按需渐进加载，绝不一次把全库塞进上下文。**

---

## 1. 渐进加载路由（按以下顺序读取）

1. **选媒介（必读 1 份）**
   - 演示文稿 / 汇报 PPT：`modes/ppt.md`（1280×720 铁契约、3 种消费模式、Spec 锁口径、内嵌讲稿与分页导出）
   - 海报 / 战报 / 信息长图：`modes/poster.md`（渠道画幅、3 秒钩子与三层权重、100% 静态零交互、高倍 PNG 导出）
   - 产品原型 / 交互界面：`modes/product.md`（流式视口、拒绝工具首屏大 Hero、多态状态机与逐态真点击验收）
2. **选风格（必读 1 份；只读 `DESIGN.md`，不读同目录 `preview.html`）**
   - 极简画廊风（默认）：`designs/apple/DESIGN.md` ｜ 华为工程胶片风：`designs/huawei/DESIGN.md`
   - 顶级咨询深蓝直角风：`designs/mckinsey/DESIGN.md` ｜ 暖纸编辑风：`designs/anthropic/DESIGN.md` ｜ 暗色精密科技风：`designs/linear/DESIGN.md`
   - 新建自定义风格：按 `designs/_template.md` 新建 `designs/<style>/DESIGN.md`（单模式种子色、字阶与反直觉微规律），不混写深浅双模式
3. **按页面内容按需加载 `patterns/`（只读命中的文件与卡片）**
   - **数据图表（14 张经典卡片）**：`patterns/charts.md`（柱/条/折线/柱折双轴/瀑布/桑基/堆叠/分组/环饼/漏斗/气泡四象限/哑铃坡度/热力队列/雷达）
   - **架构与概念图**：`patterns/diagrams.md`（分层架构、Before/After 演进、因果闭环）
   - **流程、泳道、时序与路线图**：`patterns/flows.md`（决策流程、跨角色泳道、时间轴/甘特、系统时序）
   - **表格、KPI 带与 Bento 排版**：`patterns/layout-tables.md`（决策矩阵、KPI 指标带、Bento 网格）

---

## 2. 跨媒介不可违背的全局底线

1. **单源样式变量**：颜色、圆角、线宽与字体一律引用所选 `designs/<style>/DESIGN.md` 的 CSS 变量（`var(--...)` 或 `color-mix()`）；严禁在 `:root` 外硬编码裸色号（仅 SVG `<mask>` 内控制显隐的黑白值豁免）。
2. **静态可读与零作弊**：严禁 `transform: scale(<1)` 缩字塞页；禁止文字碰撞、溢出安全区、或对比度低于 `4.5:1`；**所有设计严禁卡片/提示框/标题使用左侧粗彩条（`border-left` 强调条）**；装不下时拆页或减字，绝不缩字号突破风格白名单。
3. **口径与真实性锁定**：严禁编造数据；多页交付物必须在 `#jeffy-manifest` 锁定核心数字、口径与状态色含义；状态色 `--ok / --danger` 一律按**业务利弊**映射，非算术正负。
4. **结构契约统一**：PPT 讲稿只写在每页内部 `<aside class="speaker-notes">`（严禁废弃的 `data-notes` 属性）；演示壳体统一基于 `snippets/deck-shell.html`；SVG 跨线遮挡调用 `snippets/svg-helpers.js`（先 `fitViewBox` 后 `maskLineLabels`）。

---

## 3. 确定性体检与导出门禁（交付前必跑）

每次生成或修改 HTML 后，**必须先过机器红灯，再肉眼核验截图**，不得跳过直接宣称完成（以下命令中的 `scripts/` 相对本 Skill 根目录，目标与输出可传绝对路径；运行环境需已安装 `python`、Python `playwright` 及其 Chromium）：

```bash
# 1. 体检 + 自动出图（--sizes 传当前 style 的合法字阶白名单；须返回 ok: true 且 issues: []）
node scripts/inspect.mjs <target.html> --sizes=11,12,14,17,20,28,44,72 --shot=<preview.png>

# 2. 导出高清 PNG（2x–3x）或矢量分页 PDF（按输出扩展名自动识别格式，自动切 export-mode 并校验图片解码）
node scripts/export.mjs <target.html> <out.png>
node scripts/export.mjs <target.html> <out.pdf>
```

- **双保险验收**：`inspect.mjs` 负责拦截裸色号、非法字阶、缩放作弊、对比度（含 SVG 底层图形合成色）、文字碰撞、安全区溢出、裂图/拉伸与导出态残留；随后**必须打开生成的 `.png` 逐页肉眼复核**构图重心、焦点与信息层级，发现瑕疵即改即重跑。
- **首次环境准备**：需 Node.js 18+ 与 Python Playwright（`pip install -r requirements.txt && playwright install chromium`）。

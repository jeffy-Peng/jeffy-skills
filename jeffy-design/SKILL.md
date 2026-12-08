---
name: jeffy-design
slug: jeffy-design
displayName: Jeffy Design
version: 2.1.0
summary: 轻量级 AI 视觉设计系统：以“严控结果、放松手段”为原则，用 8 套构图几何驱动的品牌风格、14 类图表规范与确定性组装/体检/导出工具链，产出高水准汇报 PPT、高清海报与交互原型。
description: 轻量级生成式视觉设计系统，覆盖 PPT 汇报、高清海报/信息图与可交互产品原型三大媒介，内置数据图表（桑基/柱折双轴/瀑布/热力/漏斗/气泡/雷达等 14 类）、架构图、泳道流程图与决策矩阵规范，提供 Apple / Huawei / McKinsey / Anthropic / Linear / Patagonia / Song / Riso 八套生成语法风格、官方分块组装（build-deck.mjs）、确定性视觉体检与健康度仪表盘（inspect.mjs）及 PNG/PDF 矢量导出（export.mjs）。当用户要求制作 HTML 演示文稿、经营/战略汇报页、高清海报/长图、可交互产品原型或高颜值数据可视化时使用。不负责原生可编辑 .pptx 模板填充（交 ppt-master）或手绘 Excalidraw 草图。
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

> **核心架构原则**：
> 1. **三层正交解耦**：`modes/`（媒介工作流） × `designs/`（单模式视觉风格） × `patterns/`（图表与版式卡片）。**严格按需渐进加载，绝不一次把全库塞进上下文。**
> 2. **严控结果，放松手段**：严格验收视觉与事实结果（方向校准、一手反证、不炸版、看得清、导得出）；充分开放实现手段（Flex / Grid / 绝对坐标、分块组装或单文件直写，让不同模型发挥各自最强能力）。
> 3. **模糊选题先对齐，拍板后一气呵成**：收到未明确受众/大纲/数据的开放大问题且用户未要求“直接出稿”时，先做 1 轮快速摸底，交出 1 页纸提案（核心问题 + 风格理由 + 摸底发现 + 逐页 Claim）等用户一句话拍板，确认后端到端交付。

---

## 1. 渐进加载路由（按以下顺序读取）

1. **选媒介（必读 1 份）**
   - 演示文稿 / 汇报 PPT：`modes/ppt.md`（单一高杠杆停点、三必查取证、1280×720 视觉秩序与健康度闭环）
   - 海报 / 战报 / 信息长图：`modes/poster.md`（渠道画幅、3 秒钩子与三层权重、100% 静态零交互、高倍 PNG 导出）
   - 产品原型 / 交互界面：`modes/product.md`（流式视口、拒绝工具首屏大 Hero、多态状态机与逐态真点击验收）
2. **选风格（每个新主题必须重选并说明理由；只读 `DESIGN.md`，不读同目录 `preview.html`）**
   - 极简画廊风：`designs/apple/DESIGN.md` ｜ 华为工程胶片风：`designs/huawei/DESIGN.md`
   - 顶级咨询深蓝直角风：`designs/mckinsey/DESIGN.md` ｜ 暖纸编辑风：`designs/anthropic/DESIGN.md` ｜ 暗色精密科技风：`designs/linear/DESIGN.md`
   - 户外山野纪实风（Patagonia / Arc'teryx）：`designs/patagonia/DESIGN.md`（户外/文旅/环保 ESG，高频配 `L-05` 实拍大片）
   - 宋韵新中式宣纸风：`designs/song/DESIGN.md`（非遗/茶酒/文旅/文化策展，低地平线水墨留白） ｜ 满版复古创意招贴风：`designs/riso/DESIGN.md`（新消费/营销比稿/快闪活动，满版撞色几何）
   - 新建自定义风格：按 `designs/_template.md` 新建 `designs/<style>/DESIGN.md`（单模式种子色、字阶与反直觉微规律），不混写深浅双模式
3. **按页面内容按需加载 `patterns/`（只读命中的文件与卡片）**
   - **数据图表（14 张经典卡片）**：`patterns/charts.md`（柱/条/折线/柱折双轴/瀑布/桑基/堆叠/分组/环饼/漏斗/气泡四象限/哑铃坡度/热力队列/雷达）
   - **架构与概念图**：`patterns/diagrams.md`（分层架构、Before/After 演进、因果闭环）
   - **流程、泳道、时序与路线图**：`patterns/flows.md`（决策流程、跨角色泳道、时间轴/甘特、系统时序）
   - **表格、KPI 带、Bento 与影像画报**：`patterns/layout-tables.md`（决策矩阵、KPI 指标带、Bento 网格、全出血/非对称影像画报 `L-05`）

---

## 2. 跨媒介不可违背的全局底线

1. **单源样式变量**：颜色、圆角、线宽与字体引用所选 `designs/<style>/DESIGN.md` 的 CSS 变量（`var(--...)` 或 `color-mix()`）；严禁在 `:root` 外硬编码裸色号（仅 SVG `<mask>` 内控制显隐的黑白值豁免）。
2. **静态可读与零作弊**：严禁 `transform: scale(<1)` 或极小 SVG `viewBox` 缩字塞页；禁止文字碰撞、画布溢出、容器内吞字或对比度低于 `4.5:1`；**所有设计严禁卡片/提示框/标题使用左侧粗彩条（`border-left` 强调条）**。
3. **口径与真实性锁定**：严禁编造数据；开放选题须做一手源核验与反证检索；多页交付物在 `#jeffy-manifest` 锁定核心数字、口径与状态色含义；状态色 `--ok / --danger` 一律按**业务利弊**映射，非算术正负。
4. **结构契约统一**：PPT 讲稿只写在每页内部 `<aside class="speaker-notes">`（严禁废弃的 `data-notes` 属性）；演示壳体基于 `snippets/deck-shell.html`；确有 SVG 跨线遮挡需求时按需使用 `snippets/svg-helpers.js`。

---

## 3. 确定性组装、体检仪表盘与导出门禁（交付前必跑）

每次生成或修改 HTML 后，**必须先过机器硬底线、审阅健康度仪表盘，再逐页肉眼复核原分辨率截图**（以下命令中的 `scripts/` 相对本 Skill 根目录，目标与输出可传绝对路径）：

```bash
# 0. 可选：按页分块组装单文件 HTML（防长文件截断；支持 --only p01,p03,p06 快速生成代表页）
node scripts/build-deck.mjs --design <style> --slides <slides_dir> --manifest <manifest.json> --out <target.html>

# 1. 硬底线体检 + 整册健康度仪表盘 + 原图生成（自动从 #jeffy-manifest.design 识别字号白名单）
node scripts/inspect.mjs <target.html> --shot=<preview.png>

# 2. 导出高清 PNG（支持 --all-pages 批量导出逐页原图）或矢量分页 PDF（自动校验总页数与中文文本可提取）
node scripts/export.mjs <target.html> <out.png>
node scripts/export.mjs <target.html> <out.pdf>
```

- **分工明确的验收机制**：
  - **`issues`（硬底线，必须 `[]`）**：拦截裸色号、非法字阶、缩放作弊、对比度、文字碰撞、安全区溢出、容器吞字（`INNER_CLIP`）、裂图/拉伸、左侧粗彩条与导出态残留。
  - **`telemetry`（健康度仪表盘，客观读数供自主优化）**：逐页报告可见字数、主体底部留白、SVG 数量与讲稿字数，以及全册平均字数，帮助模型像设计总监一样精准调整节奏，而不以死规则误杀合理留白页。
  - **原图肉眼复核**：打开生成的原分辨率 `.png` 逐页检查焦点、留白与信息层级。
- **首次环境准备**：需 Node.js 18+ 与 Python Playwright（`python -m pip install -r requirements.txt && python -m playwright install chromium`）；脚本内置 Python 自动探测与 Google Fonts 4s 超时降级。

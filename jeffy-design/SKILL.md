---
name: jeffy-design
slug: jeffy-design
displayName: Jeffy Design
version: 3.0.0
summary: 轻量级生成式视觉设计系统（纯 Node.js 单运行时）：8 套 SSOT 品牌风格、确定性组装/体检/导出工具链与 5 类几何微预编译器，产出高水准汇报 PPT、高清海报与交互原型。
description: 轻量级生成式视觉设计系统，覆盖 HTML 演示文稿/经营战略汇报 PPT、高清海报/战报长图与可交互产品原型的设计、制作、局部改稿、跨媒介转换与视觉体检导出。内置 8 套 YAML+CSS 单一真相源风格（Apple/Huawei/McKinsey/Anthropic/Linear/Patagonia/Song/Riso）、安全组装器（build-deck.mjs）、浏览器原生体检器（inspect.mjs）、双源 PDF/PNG 导出器（export.mjs）与 5 类数学图表预编译器（chart-gen.mjs）。不负责原生 .pptx 模板填充（交 ppt-master）、纯单张无版面图表/架构图（交 diagram-design/architecture-map）、手绘草图（交 excalidraw）或云端部署应用（交 lark-apps）。
tags: [design-system, ppt, poster, prototype, data-visualization]
license: MIT
homepage: https://github.com/jeffy-Peng/jeffy-skills
iconUrl: https://raw.githubusercontent.com/jeffy-Peng/jeffy-skills/main/jeffy-design/assets/icon.png
---

# Jeffy Design v3.0 · 轻量级生成式视觉设计系统

> **核心原则**：① **三层正交渐进加载**（`modes/` × `designs/` × `patterns/`，绝不一次读全库）；② **严控结果、放松手段**（长稿 PPT >4 页走 `build-deck.mjs`，单页/短稿可直写，页内 Flex/Grid 自由）；③ **模糊选题先对齐，拍板后端到端交付**（精雕档先交 1 页纸媒介自适应提案，默认附“如需 `.pptx` 二次编辑转交 `ppt-master`”）。

## 1. 渐进加载路由（按序按需读取）

1. **选媒介（必读 1 份）**：演示文稿 `modes/ppt.md` ｜ 海报/战报/长图 `modes/poster.md` ｜ 产品原型 `modes/product.md`
2. **选风格（从下表直接 8 选 1，选定后只读 1 份 `designs/<style>/DESIGN.md`，绝不读 `preview.html`）**：

| 风格 | 明暗 | 气质与核心秩序 | 首选场景 | 避坑与兼容 |
|---|---|---|---|---|
| `apple` | 浅 | 雾面铝灰+大留白 Bento 画廊 | 科技发布/轻 SaaS/极简海报 | 高密 B2B 表格改选 `huawei`/`mckinsey` |
| `huawei` | 浅 | 纯白底+冷灰工程块+2px 华为红眉线 | 经营分析/ICT 架构/政企交付 | 禁 16px+ 大圆角与感性促销 |
| `mckinsey` | 浅 | 0px 锐利直角+深海蓝+电光蓝点睛 | 战略咨询/董事会/投委会报告 | 禁圆角与多柱涂满电光蓝 |
| `anthropic` | 浅 | 暖象牙纸+衬线大字+陶土色点睛 | AI 研究/方法论/知识产品 | 禁冰冷科技蓝与高密塞满 |
| `linear` | 暗 | 石墨黑+1px 发丝线+薰衣草紫蓝 | 开发者工具/技术架构/暗色看板 | 纯暗色单模式；**需纸质打印请改选浅色** |
| `patagonia` | 浅 | 高海拔实拍/等高线底纹+砂岩纸 | 户外/文旅/ESG/品牌落地页 | 不推荐复杂后台；无图走 `topo-contour.svg` |
| `song` | 浅 | 古宣素白+低水墨远山+方寸朱砂印 | 非遗/茶酒/文旅/文化策展 | 不推荐复杂后台；禁四边方卡片 |
| `riso` | 暗 | 深钴蓝天幕+陶橘圆盘+芥末黄色带 | 新消费/营销比稿/快闪海报 | 不推荐复杂后台与严肃财报 |

- 自定义风格按 `designs/_template.md` 编写 YAML Frontmatter + `:root` 块，脚本自动识别（支持 `--design-file <path>`）；企业 VI 换主色用 `--brand "#HEX"` 或 `--brand-json` 自动 OKLCH 安全派生。
3. **按需加载 `patterns/`（只读命中的文件）**：`charts.md`（14 类图表与 `chart-gen.mjs`） ｜ `diagrams.md`（架构/因果） ｜ `flows.md`（流程/泳道/时序/甘特/状态） ｜ `layout-tables.md`（矩阵/KPI/Bento/`L-05`）。

## 2. 跨媒介全局底线

1. **单源样式变量**：`:root` 外严禁裸色号（仅 SVG `<mask>` 黑白值豁免）；严禁任何卡片/标题左侧粗彩条（`border-left`/`inset box-shadow`/`::before` 竖条）。
2. **静态可读与零作弊**：严禁 `transform: scale(<0.95)`、`scale`、`zoom` 或极小 SVG `viewBox` 缩字塞页；禁止文字碰撞、安全区溢出、容器吞字（`INNER_CLIP`）或对比度不足（正文 `4.5:1` / 大字 `3.0:1`）。
3. **真实素材与口径红线**：严禁编造数据或盗链外部图床；无真实二维码时严禁伪造假 SVG 码（必须挂 `data-placeholder="qr"` 占位框）；本地图片单文件分享前用 `--inline-local-images` 安全内联；Logo 保持原色，暗底配 `.logo-plate` 或单色反白；状态色 `--ok/--danger` 按业务利弊映射。
4. **结构契约统一**：PPT 讲稿只写每页内部 `<aside class="speaker-notes">`；壳体用 `snippets/{deck,poster,product}-shell.html`；复杂几何图（饼/环/雷达/瀑布/桑基/甘特）用 `chart-gen.mjs` 原地预编译。

## 3. 确定性组装、体检与导出门禁（纯 Node.js 18+ 单运行时）

以下命令中的 `<SKILL_ROOT>` 替换为本 Skill 根目录，输入/输出路径传绝对路径或相对当前目录路径：

```bash
# 0. 分块组装 PPT（可选 --only p01,p03 / --brand "#HEX" / --inline-local-images / --clean-client / --offline）
node <SKILL_ROOT>/scripts/build-deck.mjs --design <style> --slides <dir> --manifest <manifest.json> --out <deck.html>

# 1. 可选：单文件直写时原地预编译 5 类数学图表（pie/donut/radar/waterfall/sankey/gantt）
node <SKILL_ROOT>/scripts/chart-gen.mjs <target.html>

# 2. 浏览器原生体检 + 1x 自审图（issues 必须 []；无浏览器环境可加 --static-only）
node <SKILL_ROOT>/scripts/inspect.mjs <target.html> --shot <preview.png>

# 3. 高清 PNG（--all-pages 逐页）或矢量分页 PDF（自动双源校验总页数与中文可提取；可选 --with-notes）
node <SKILL_ROOT>/scripts/export.mjs <target.html> <out.png>
node <SKILL_ROOT>/scripts/export.mjs <target.html> <out.pdf>
```

- **三级验收机制**：`issues`（10 条硬底线，必须 `[]`） ｜ `warnings`（软告警，`--strict` 升级） ｜ `telemetry`（字数/时长/复读率/字体降级读数）。有视觉能力须肉眼复核 `1x` 截图；纯文本环境显式声明“已执行结构化遥测自审，未执行视觉看图”。
- **环境准备（纯 Node.js，零 Python、零 160MB 浏览器下载）**：在 `<SKILL_ROOT>` 执行 `npm install`（仅装 `playwright-core` + `pdfjs-dist`，自动复用本机 Edge/Chrome）。`tests/` 仅用于开发期回归，日常执行勿读。

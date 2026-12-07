# jeffy-design v3

轻量级生成式视觉设计系统（Agent Skill），采用 **`modes/`（媒介） × `designs/`（单模式生成语法风格） × `patterns/`（轻量语义红线与模式卡片）** 三层正交架构，覆盖 **PPT 汇报、高清海报/信息图、可交互产品原型** 三大媒介，并内置确定性视觉体检与导出门禁。

## 目录结构

```text
jeffy-design/
├── SKILL.md                    # 总入口（≤80 行，渐进加载路由与全局底线）
├── modes/                      # 媒介层：画布契约、思考流、A/B/C 路由与验收
│   ├── ppt.md                  # 1280×720 演示文稿（3 消费模式、内嵌逐字稿、分页 PDF）
│   ├── poster.md               # 海报/战报/信息长图（3 秒钩子、静态零交互、高倍 PNG）
│   └── product.md              # 产品原型/工作台（流式视口、多态状态机、逐态验收）
├── designs/                    # 风格层：种子色 + color-mix 派生 + 字阶 + 反直觉微规律 + Voice
│   ├── _template.md            # 新增风格标准模板
│   ├── apple.md                # Apple 经典极简画廊风（附 apple.preview.png）
│   ├── huawei.md               # Huawei 华为内部工程胶片风（附 huawei.preview.png）
│   ├── mckinsey.md             # McKinsey 顶级咨询深蓝纸面风（附 mckinsey.preview.png）
│   ├── anthropic.md            # Anthropic 暖纸克制编辑风（附 anthropic.preview.png）
│   └── linear.md               # Linear 暗色精密科技风（附 linear.preview.png）
├── patterns/                   # 模式层：不可违背的语义红线 + 精简模式卡片
│   ├── charts.md               # 14 张经典数据图表（桑基/柱折双轴/瀑布/热力/漏斗/气泡/雷达等）
│   ├── diagrams.md             # 分层架构、Before/After 变更对比、因果反馈环
│   ├── flows.md                # 主干流程、跨角色泳道、时间轴/甘特、时序交互
│   └── layout-tables.md        # 决策矩阵、KPI 指标带、Bento 网格与反 AI 味清单
├── snippets/                   # 极简共享基础设施
│   ├── deck-shell.html         # 演示壳体（<aside class="speaker-notes">、分步揭晓、export-mode）
│   └── svg-helpers.js          # SVG 自动遮线（maskLineLabels）、图例换行、视区自适配
└── scripts/                    # 确定性门禁与导出工具（需 Python Playwright + Chromium）
    ├── inspect.mjs             # 静态 + 浏览器逐页/逐态红灯体检（0 报错门禁）
    └── export.mjs              # 高清 PNG（2x–3x）与纯净矢量分页 PDF 导出
```

## 快速命令

```bash
# 1. 确定性视觉体检 + 自动逐页/逐态截图（--sizes 传入所选风格的合法字阶白名单）
node scripts/inspect.mjs <target.html> --sizes=11,12,14,17,20,28,44,72 --shot=<preview.png>

# 2. 按输出扩展名导出高清 PNG（支持 --scale=2|3）或纯净分页矢量 PDF
node scripts/export.mjs <target.html> <out.png> --scale=2
node scripts/export.mjs <target.html> <out.pdf>
```

## 风格预览（5 套单模式生成语法）

| Apple · 经典极简画廊风 (`apple.md`) | Huawei · 华为内部工程胶片风 (`huawei.md`) |
|---|---|
| ![Apple Preview](designs/apple.preview.png) | ![Huawei Preview](designs/huawei.preview.png) |

| McKinsey · 顶级咨询深蓝纸面风 (`mckinsey.md`) | Anthropic · 暖纸克制编辑风 (`anthropic.md`) |
|---|---|
| ![McKinsey Preview](designs/mckinsey.preview.png) | ![Anthropic Preview](designs/anthropic.preview.png) |

| Linear · 暗色精密科技风 (`linear.md`) | |
|---|---|
| ![Linear Preview](designs/linear.preview.png) | |

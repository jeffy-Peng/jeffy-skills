# Jeffy Design v3.0

轻量级生成式视觉设计系统（纯 Node.js 单运行时）：覆盖 **PPT 演示文稿**、**高清海报/长图** 与 **可交互产品原型** 三大媒介，内置 8 套 YAML+CSS 单一真相源（SSOT）品牌风格与确定性组装、体检、预编译和导出工具链。

## 目录结构

```text
jeffy-design/
├── SKILL.md                  # 渐进加载主入口（≤80 行，内置 8 行风格速查表）
├── package.json              # 纯 Node.js 18+ 依赖（playwright-core + pdfjs-dist）
├── modes/                    # 三大媒介工作流（ppt / poster / product）
├── designs/                  # 8 套 SSOT 品牌风格 + _template.md 自定义模板
│   └── <style>/{DESIGN.md, preview.html, preview.png}
├── patterns/                 # 4 类图表与版式卡片（charts / diagrams / flows / layout-tables）
├── snippets/                 # 壳体与运行时（deck/poster/product-shell.html, svg-helpers.js, topo-contour.svg）
├── scripts/
│   ├── lib/common.mjs        # SSOT 解析、OKLCH 品牌派生、CLI、Strict Network、原子写入
│   ├── build-deck.mjs        # 安全组装器（支持 --only / --brand / --inline-local-images / --clean-client / --unpack）
│   ├── chart-gen.mjs         # 5 类纯数学几何原地预编译器（pie/donut/radar/waterfall/sankey/gantt）
│   ├── inspect.mjs           # 浏览器原生体检器（issues / warnings / telemetry + --static-only）
│   └── export.mjs            # 高清 PNG / 矢量 PDF 导出与 pdfjs-dist 双源文本校验
└── tests/
    └── verify-skill.mjs      # 单浏览器极速双基准自动化回归守卫（正例 + 35+ 红队负例）
```

## 快速开始

```bash
# 1. 安装纯 Node 轻量依赖（自动复用本机 Edge / Chrome，无需 Python 或额外下载 160MB Chromium）
npm install

# 2. 分块组装 PPT
node scripts/build-deck.mjs --design huawei --slides ./slides --manifest ./manifest.json --out ./deck.html

# 3. 确定性视觉体检 + 生成 1x 自审截图
node scripts/inspect.mjs ./deck.html --shot ./preview.png

# 4. 导出高清 PNG / 矢量 PDF（自动校验页数与中文文本可提取）
node scripts/export.mjs ./deck.html ./deck.pdf
node scripts/export.mjs ./deck.html ./deck.png --all-pages

# 5. 运行全库自动化回归测试
npm run verify
```

## 许可

MIT License

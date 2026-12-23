# 可交互产品原型模式工作流（modes/product.md）

## 1. 标准 `#jeffy-manifest` Schema（与 `inspect.mjs` 1:1 对齐）

```json
{
  "mode": "product",
  "submode": "workspace",
  "design": "linear",
  "viewport": "1440x900",
  "title": "智能质检工单工作台"
}
```
- `submode` 精准分流（消除一刀切误杀）：
  - `workspace`（默认后台/工具工作台）：**拒绝首屏大 Hero**，直入操作区；必含 `normal` / `empty` / `error` 三态；推荐使用 `linear`/`huawei`/`mckinsey`/`anthropic`/`apple(轻SaaS)`。
  - `landing`（品牌/营销落地页）：允许首屏 Hero 与展示型风格（`patagonia`/`song`/`riso` 放行），免检 `empty`/`error` 态。
  - `form-flow`（表单/向导流）：检 `normal` + `error` 校验态，豁免 `empty` 态。
  - `dashboard`（交互式数据大屏/可探索信息图）：允许固定比例视口与筛选联动，豁免 `empty` 态。
  - `detail`（详情/文档阅读页）：免检三态。

## 2. 流式视口、移动画框与多态状态机契约

1. **流式视口与移动端评审体验**：基于 `snippets/product-shell.html` 开发——桌面原型自然铺满视口；移动端原型在 `<body>` 挂 `data-device="mobile"`，宽屏桌面打开自动居中 `390px` 轻量画框防畸形拉伸，在 `≤480px` 手机断点自动撤框铺满。
2. **多态联动契约**：
   - 使用悬浮折叠角标 `[data-prototype-bar]`（带 `data-print-hide`，导出自动隐藏，不污染真实 UI）挂 `[data-inspect-state="normal|empty|error"]` 触发器；
   - 点击任意触发器必须同步更新 `document.body.dataset.currentState`（声明了触发器却不更新状态会被 `inspect.mjs` 报 `STATE_NO_RESPONSE` 硬拦截）；
   - 打开 Modal/Drawer 时须提供显式关闭按钮 `[data-close-modal]`，切态前不阻断后续交互。
3. **响应式与无障碍细节**：
   - 宽表格容器挂 `[data-scroll-x]`（合法 `overflow-x: auto` 豁免 `INNER_CLIP`）；单行 `text-overflow: ellipsis` 截断在 Product 模式自动豁免；
   - 移动端断点（`width <= 480`）可点击按钮触控热区建议 `≥44×44px`；所有控件支持原生语义标签与 `:focus-visible`；
   - 交互微动效覆盖 5 态（`hover / active / focus-visible / loading / disabled`），仅动 `transform/opacity`，尊重 `prefers-reduced-motion`；切态保持容器高度稳定防 CLS 抖动；
   - 按钮配色契约：实心主按钮统一使用 `background: var(--accent-fill, var(--accent)); color: var(--accent-solid-fg, var(--accent-fg));`（兼容 `linear` 等暗色风格）。

## 3. 分层多断点验收与导出命令

主断点跑全量多态，副断点自动跑首屏布局/溢出/碰撞/移动端热区检查（避免 3×5 矩阵爆炸）：
```bash
node <SKILL_ROOT>/scripts/inspect.mjs <app.html> --mode product --viewports=1440x900,1280x800,390x844 --shot <preview.png>
node <SKILL_ROOT>/scripts/export.mjs <app.html> <app.png> --scale=2
```

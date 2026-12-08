# Apple · 经典极简画廊风

> **一句话定位**：雾面铝灰与纯白交替的大留白画廊，以深炭主墨、超大英雄数字与 Bento 便当盒建立秩序，全页只留一个克制交互蓝。  
> **适用场合**：科技/硬件汇报与发布会 PPT、高质感产品 UI、极简品牌海报  
> **禁用场合**：强促销打折海报、廉价霓虹赛博风、超高密度多表金融终端  
> **字体来源**：`hybrid`（Mac 原生优先命中 `SF Pro / PingFang SC`，跨平台零安装自动加载 `Inter + Noto Sans SC + JetBrains Mono` Webfont，离线无感回落系统字体）  
> **风格旋钮（1–10）**：版式变化度 `4` ｜ 动效克制度 `3` ｜ 信息密度 `3`

---

## 1. 种子色与数学派生律（严禁在 `:root` 之外写任何裸色号）

```css
:root {
  /* 种子表面与文字（强制成对使用） */
  --bg: #F5F5F7;             --fg: #1D1D1F;
  --surface: #FFFFFF;        --surface-fg: #1D1D1F;
  --muted-fg: #6E6E73;
  --accent: #0066CC;         --accent-fg: #FFFFFF;
  --accent-hover: #0071E3;
  --border: color-mix(in srgb, var(--fg) 9%, transparent);

  /* 经典纯净质感，禁用渐变与玻璃特效 */
  --expressive: none;

  /* 状态种子色（Apple HIG，微调确保白底对比度 ≥4.5:1） */
  --ok: #1E7E34;             --warn: #B25000;          --danger: #D70015;

  /* 分类种子色板（多类别严格按序取用） */
  --chart-1: #0066CC;        --chart-2: #1E7E34;
  --chart-3: #B25000;        --chart-4: #5856D6;       --chart-5: #6E6E73;

  /* 跨平台字体栈（原版优先：SF Pro Display/Text + SF Pro SC/PingFang SC，非苹果平台优雅回落 Inter/Noto Sans SC） */
  --font-display: "SF Pro Display", "SF Pro SC", "PingFang SC", "Inter", "Segoe UI Variable Display", "Noto Sans SC", "Microsoft YaHei", -apple-system, sans-serif;
  --font-body: "SF Pro Text", "SF Pro SC", "PingFang SC", "Inter", "Segoe UI Variable Text", "Noto Sans SC", "Microsoft YaHei", -apple-system, sans-serif;
  --font-mono: "SF Mono", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  /* 4px 基准模数与常用形体 */
  --unit: 4px;
  --radius-sm: 10px;         --radius-md: 20px;        --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 180ms;         --dur-base: 300ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);          /* 无多余回弹的阻尼弹簧感 */
}
```

- **跨平台零安装 Webfont 引入（推荐放 `<head>`，联网生效、离线自动回落）**：
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@600&family=Noto+Sans+SC:wght@400;600;700&display=swap" />
```
- **派生律（永不穷举灰阶或色阶）**：多档中性灰阶由 `color-mix(in srgb, var(--fg) <比例>, var(--bg))` 派生（如 `55% / 36% / 22% / 10%`）；热力图/面积淡底由 `color-mix(in srgb, var(--accent) <比例>, var(--surface))` 派生（如 `10% / 24% / 45% / 72% / 100%`）。

---

## 2. 无断档字阶、中英文字距与可直接挂用的排版类

- **允许字号白名单（px）**：`11, 12, 14, 17, 20, 28, 44, 72`（海报 `hero/display` 可按 `1.3x–1.7x` 放大；移动端 `h1` `0.85x`、正文行高收紧至 `1.36`）。
- **三档行高律**：大标题紧 `1.02–1.20` ｜ 正文舒展 `1.47`（移动 UI `1.36`） ｜ 图表与紧凑标签 `1.30–1.42`。
- **中英文字距分离律**：中文正文与常规标题字距保持 **`0`**；负字距仅用于英文、数字及超大标题（`44px+`）。

```css
/* 直接挂 class，不手敲散装字号与行高 */
.t-hero    { font: 700 72px/1.10 var(--font-display); letter-spacing: -0.03em; }
.t-display { font: 700 44px/1.14 var(--font-display); letter-spacing: -0.02em; }
.t-h1      { font: 600 28px/1.22 var(--font-display); letter-spacing: -0.015em; }
.t-h2      { font: 600 20px/1.30 var(--font-display); }
.t-body    { font: 400 17px/1.47 var(--font-body); }
.t-body-sm { font: 400 14px/1.40 var(--font-body); }
.t-caption { font: 400 12px/1.42 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 600 11px/1.30 var(--font-mono); letter-spacing: 0.06em; color: var(--muted-fg); }
```

---

## 3. 空间模数、材质血统与焦点克制

- **4px 空间模数**：所有 `padding / gap / margin` 必须是 `4px` 的整数倍（默认推荐：Bento/卡片内边距 `24px`、网格间隙 `16px`、标题与正文间距 `8px`、主按钮高 `36px` 全圆胶囊）。
- **材质与层级（写死）**：**零投影、零渐变、零玻璃特效**；严格靠 `--bg`（铝灰）与 `--surface`（纯白）明暗交替 + `1px solid var(--border)` 分层。
- **构图几何原语（打破默认方卡片）**：
  - **画廊单焦点居中舞台**：整页只放 1 句超大短标题 + 1 枚 `72px` 英雄数字或居中高清硬件/产品图，四周保留 40%+ 雾面铝灰呼吸留白；
  - **非对称 Bento 便当盒**：主角大格占 45%–55% 视觉权重，辅格用纯白 `20px` 大圆角静静错落，每格只放 1 个核心事实，绝不塞满三行小字；
  - **双屏对比展台**：左右 50/50 无框大字对比（旧代灰字 vs 新代深炭+交互蓝数字），靠字号落差而非表格线建立对比；
  - **配套影像画风**：极简棚拍硬件/产品实拍、高洁净度纯色或铝灰底微距特写，允许透明底产品图带极轻接触投影。
- **视觉克制**：`--accent` 单屏/单页最多 **1–2 处**；正文对比度 **≥ 4.5:1**（`#1D1D1F` 在 `#F5F5F7` 上 `15.1:1`，`#0066CC` 在 `#FFFFFF` 上 `5.5:1`）。
- **图表血统**：发布会/海报追求极简去噪（去冗余网格与刻度、突出 `hero-stat`）；多分类按 `--chart-1..5` 顺序；单焦点用 `var(--accent)` + 派生灰阶；状态色 `--ok / --danger` 严格按**业务利弊**映射（非算术正负）；SVG 内部可见配色与字体一律使用 `var(--...)`（仅 `<mask>` 内控制显隐的黑白值豁免）。
- **反直觉微规律（神似密码）**：
  - **刻意跳过 `font-weight: 500`**：字重阶梯只用 `400 / 600 / 700`（常规标题偏 `600` 半粗而非 `700` 过重），保持画廊通透感。
  - **正文坚持 `17px` 而非 `16px`**：多出的 1px 配合 `1.47` 行高，让阅读节奏从“工具扫描”转为“从容阅读”。
  - **UI 控件零阴影**：卡片、按钮、文字一律零阴影；若页面含真实透明底产品实拍图，仅允许产品图本身带极轻接触投影。
  - **非苹果平台回落补偿**：Windows 回落至微软雅黑/Inter 时，大标题可微收紧 `-0.01em` 字距以保“Apple tight”紧凑感。

---

## 4. 动效物理红线

- 仅动 `transform / opacity`；无多余回弹的阻尼弹簧感（`180–300ms`，`var(--ease-out)`）；禁 `scale(0)` 起步（最低 `0.96`）；无动效模式或 `body.export-mode` / 静态导出直出终态。

---

## 5. 文案语感（Voice）与禁忌

- **句式与节奏**：短句、断句干脆，善用对比与留白，少用修饰性长从句。
- **用词倾向**：克制、具体、重体验结果与可感知的量化突破，用事实和动作说话。
- **禁忌腔调**：禁止营销感叹号、禁止堆砌“全面赋能 / 强势打造 / 生态闭环 / 颠覆性”等空泛热词。
- **正反短例**：*不好*：“强势赋能下一代极致续航体验” → *好*：“满电续航 22 小时。从早到晚，不用找插座。”
- **视觉禁忌**：严禁彩色渐变背景、严禁厚重 `box-shadow`、严禁三等宽默认卡片、严禁把多个无关元素涂满 `#0066CC`。

> *配套视觉预览卡*：[preview.html](preview.html)

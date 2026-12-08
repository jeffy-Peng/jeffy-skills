# Anthropic · 暖纸克制编辑风

> **一句话定位**：以暖象牙纸面（`#FAF9F5`）、燕麦浅卡（`#F5F4ED`）与暖炭黑墨（`#141413`）营造研究实验室的静谧书卷感，用“典雅衬线大标题 + 干净无衬线正文”和克制陶土色点睛。  
> **适用场合**：AI 研究与产品方法论汇报、思想领导力白皮书、深度长文信息图、安静克制的创作/知识型产品界面  
> **禁用场合**：强促销电商海报、高密度金融交易终端、赛博暗黑科技风  
> **字体来源**：`hybrid`（原版名排首位，跨平台零安装自动加载 `Source Serif 4 + Inter + JetBrains Mono + Noto Serif/Sans SC` Webfont，离线无感回落）  
> **风格旋钮（1–10）**：版式变化度 `4` ｜ 动效克制度 `2` ｜ 信息密度 `4`

---

## 1. 种子色与数学派生律（严禁在 `:root` 之外写任何裸色号）

```css
:root {
  /* 种子表面与文字（暖象牙纸面 + 燕麦卡片 + 暖炭黑墨，拒绝冰冷纯白纯黑） */
  --bg: #FAF9F5;             --fg: #141413;            /* 暖炭黑，暖纸底 17.6:1 */
  --surface: #F0EFE7;        --surface-fg: #141413;    /* 燕麦浅卡，微弱暖度分层 */
  --muted-fg: #5E5D59;                                 /* 暖石板灰，暖纸底 6.2:1 / 燕麦底 5.7:1 */
  --accent: #A84A28;         --accent-fg: #FAF9F5;     /* 深陶土赤褐，暖纸底 5.6:1 / 燕麦底 5.2:1 */
  --accent-hover: #8E3C1E;
  --border: color-mix(in srgb, var(--fg) 12%, transparent);

  /* 纯净纸媒触感，全面禁渐变、禁玻璃、禁霓虹 */
  --expressive: none;

  /* 状态种子色（按暖纸底校准，确保对比度 ≥4.5:1） */
  --ok: #266A3E;             --warn: #9E5200;          --danger: #B42318;

  /* 分类种子色板（暖陶土、深炭、鼠尾草绿、暖石板蓝、燕麦灰） */
  --chart-1: #A84A28;        --chart-2: #141413;
  --chart-3: #266A3E;        --chart-4: #3D5A73;       --chart-5: #87867F;

  /* 跨平台字体栈（原版优先：Anthropic Serif/Sans + Source Serif 4/Inter/思源宋黑 Webfont） */
  --font-display: "Anthropic Serif", "Source Serif 4", Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", serif;
  --font-body: "Anthropic Sans", "Inter", "Segoe UI Variable Text", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "SF Mono", "JetBrains Mono", Consolas, Menlo, monospace;

  /* 4px 基准模数与温润克制圆角 */
  --unit: 4px;
  --radius-sm: 6px;          --radius-md: 12px;        --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 160ms;         --dur-base: 260ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
}
```

- **跨平台零安装 Webfont 引入（推荐放 `<head>`，联网生效、离线自动回落）**：
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=JetBrains+Mono:wght@500&family=Noto+Sans+SC:wght@400;600&family=Noto+Serif+SC:wght@500;600&family=Source+Serif+4:wght@500;600&display=swap" />
```
- **派生律（永不穷举灰阶或色阶）**：多档暖灰由 `color-mix(in srgb, var(--fg) <比例>, var(--bg))` 派生（如 `62% / 36% / 18% / 8%`）；淡陶土高亮底或热力色阶由 `color-mix(in srgb, var(--accent) <比例>, var(--bg))` 派生（如 `8% / 20% / 44% / 85% / 100%`）。

---

## 2. 无断档字阶、中英文字距与可直接挂用的排版类

- **允许字号白名单（px）**：`11, 12, 14, 16, 20, 28, 42, 60`（大留白编辑排版；封面主标题可按 `1.2x–1.4x` 放大）。
- **三档行高律**：衬线大标题 `1.12–1.24` ｜ 正文舒展 `1.56`（书卷阅读呼吸感） ｜ 图表与注脚 `1.35–1.42`。
- **中英文字距分离律**：中文正文与常规标题字距保持 **`0`**；细微负字距仅用于英文大字。

```css
/* 直接挂 class，不手敲散装字号与行高 */
.t-hero    { font: 500 60px/1.10 var(--font-display); }
.t-display { font: 500 42px/1.14 var(--font-display); }
.t-h1      { font: 600 28px/1.24 var(--font-display); }
.t-h2      { font: 600 20px/1.32 var(--font-display); }
.t-h3      { font: 600 16px/1.38 var(--font-body); }
.t-body    { font: 400 14px/1.56 var(--font-body); }
.t-caption { font: 400 12px/1.42 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 500 11px/1.30 var(--font-mono); letter-spacing: 0.05em; color: var(--muted-fg); }
```

---

## 3. 空间模数、材质血统与焦点克制

- **4px 空间模数**：所有 `padding / gap / margin` 必须是 `4px` 的整数倍（推荐：页面留白 `40px 56px`、大留白编辑区、卡片内边距 `20px–24px`）。
- **材质与层级（写死）**：**零投影、零渐变、零玻璃、零左侧粗彩条**；靠暖象牙纸（`--bg`）与燕麦浅卡（`--surface`）的极轻色差 + 暖灰 `1px` 细线分层。
- **构图几何原语（打破“AI 卡片模板”，回归杂志书页感）**：
  - **左窄右宽书籍双栏**：左侧 30% 留给章节序码、核心短判断或 Pull Quote（拉页大字引语），右侧 70% 放舒展长论据或简洁图表，中间靠留白与 1px 细线分隔，**严禁每页堆 3 个并排燕麦色小卡片**；
  - **水平细线编排流**：用顶部 `1px solid var(--border)` 水平分割线取代四边封闭方盒，让文字直接呼吸在暖象牙纸面上；
  - **L-05 纪实摄影对开**：文化、研究现场或人物故事页直接走左图右文无边框切齐，用真实摄影冲淡纯文字静态感；
  - **配套影像画风**：自然光胶片纪实摄影、暖调静物或极简手绘线稿插画，绝不用冷冰冰的 3D 渲染与塑料感商务图。
- **视觉克制**：全页 90%+ 为暖中性纸墨色；陶土色 `--accent` 全页仅点睛 **1–2 处**（焦点数字或关键结论），按钮首选暖炭黑实心或燕麦线框；全页对比度 **≥ 4.5:1**。
- **图表血统**：安静、学术、零花哨——单焦点用陶土色 `--accent` + 暖灰阶，多系列用低饱和大地色板；状态色 `--ok / --danger` 按**业务利弊**映射；SVG 内可见配色与字体一律使用 `var(--...)`（仅 `<mask>` 内显隐黑白值豁免）。
- **反直觉微规律（神似密码）**：
  - **拒绝纯白 `#FFFFFF` 与纯黑 `#000000`**：暖象牙 `#FAF9F5` 与暖炭 `#141413` 去掉了电子屏的冷硬刺眼感，这是研究实验室编辑风的灵魂。
  - **大字号用中细字重（`500`）而非粗黑**：靠衬线笔形与大留白建立沉静说服力，绝不靠粗体抢戏。
  - **主操作按钮常为暖炭黑（`--fg`）而非高饱和彩色**：彩色留给真正的数据焦点，界面控件尽量低调隐身。
  - **无衬线短引导 + 衬线主句**：小眉标/标签用无衬线保持现代利落，主判断用衬线体赋予论文与深度思考的质感。

---

## 4. 动效物理红线

- 极度克制：仅动 `opacity / transform`（`160–260ms`，平滑无弹跳）；文字与论点优先安静直出，`body.export-mode` 零动效残留。

---

## 5. 文案语感（Voice）与禁忌

- **句式与节奏**：**平和、诚实、逻辑缜密**，像一位思路清晰的资深研究员在把复杂机制娓娓道来。
- **用词倾向**：精准、坦诚披露边界与不确定性（如“前提条件、已知局限、实测样本”），重视机制解释而非口号宣称。
- **禁忌腔调**：严禁夸张营销词（如“最强、颠覆、吊打、炸裂”）、严禁感叹号轰炸与空洞商业黑话。
- **正反短例**：*不好*：“全面颠覆传统工作流，实现十倍效能爆发！” → *好*：“把重复校对交回确定性脚本后，团队把时间留给了结构判断与边界核查。”
- **视觉禁忌**：严禁冰冷科技蓝/霓虹紫、严禁厚重阴影、严禁卡片/标题左侧粗彩条（`border-left`）、严禁高密度塞满整页破坏纸面呼吸感。

> *配套视觉预览卡*：[preview.html](preview.html)

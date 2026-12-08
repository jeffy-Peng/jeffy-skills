# McKinsey · 顶级咨询深蓝纸面风

> **一句话定位**：以纯白纸面与 `0px` 锐利直角构筑绝对权威感，深海蓝定骨架、电光蓝做唯一行动点睛，用金字塔结论与精密图表说服决策层。  
> **适用场合**：战略咨询报告、董事会/投委会汇报 PPT、行业白皮书与经营分析长图  
> **禁用场合**：强促销打折海报、娱乐社交产品、大圆角可爱/潮玩风格  
> **字体来源**：`hybrid`（原版名排首位，跨平台零安装自动加载 `Source Serif 4 + Inter + Noto Serif/Sans SC` Webfont，离线无感回落系统字体）  
> **风格旋钮（1–10）**：版式变化度 `4` ｜ 动效克制度 `2` ｜ 信息密度 `6`

---

## 1. 种子色与数学派生律（严禁在 `:root` 之外写任何裸色号）

```css
:root {
  /* 种子表面与文字（纯白纸面 + 深海蓝主墨 + 极浅冷灰辅助块） */
  --bg: #FFFFFF;             --fg: #051C2C;            /* 麦肯锡深海蓝，白底 17.3:1 */
  --surface: #F7F7F7;        --surface-fg: #051C2C;
  --muted-fg: #59656F;                                 /* 冷灰次级字，白底 5.9:1 / 浅灰底 5.5:1 */
  --accent: #2251FF;         --accent-fg: #FFFFFF;     /* 麦肯锡电光蓝，白底 5.1:1 */
  --accent-hover: #1C44DC;
  --border: color-mix(in srgb, var(--fg) 14%, transparent);

  /* 纯粹编辑纸面质感，全面禁渐变、禁投影、禁玻璃 */
  --expressive: none;

  /* 状态种子色（均保证白底与浅灰底对比度 ≥4.5:1） */
  --ok: #137333;             --warn: #A84A00;          --danger: #C41C2E;

  /* 分类种子色板（深海蓝/电光蓝/冷青/中性灰，严谨咨询色序） */
  --chart-1: #051C2C;        --chart-2: #2251FF;
  --chart-3: #0077B6;        --chart-4: #59656F;       --chart-5: #A3B1BD;

  /* 跨平台字体栈（原版优先：Bower/McKinsey Sans + Source Serif 4/Inter/思源宋黑 Webfont） */
  --font-display: "Bower", "McKinsey Sans", "Source Serif 4", Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", serif;
  --font-body: "McKinsey Sans", "Inter", "Segoe UI Variable Text", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", Arial, sans-serif;
  --font-mono: "SF Mono", Consolas, Menlo, monospace;

  /* 4px 基准模数与 0px 锐利直角形体 */
  --unit: 4px;
  --radius-sm: 0px;          --radius-md: 0px;         --radius-pill: 0px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 150ms;         --dur-base: 220ms;
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
}
```

- **跨平台零安装 Webfont 引入（推荐放 `<head>`，联网生效、离线自动回落）**：
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Noto+Sans+SC:wght@400;600;700&family=Noto+Serif+SC:wght@500;600&family=Source+Serif+4:wght@500;600&display=swap" />
```
- **派生律（永不穷举灰阶或色阶）**：多档中性灰阶由 `color-mix(in srgb, var(--fg) <比例>, var(--bg))` 派生（如 `65% / 35% / 16% / 6%`）；推荐列淡蓝底或热力色阶由 `color-mix(in srgb, var(--accent) <比例>, var(--bg))` 派生（如 `8% / 20% / 45% / 85% / 100%`）。

---

## 2. 无断档字阶、中英文字距与可直接挂用的排版类

- **允许字号白名单（px）**：`11, 12, 14, 16, 20, 28, 44, 60`（适配咨询报告的强主次层级；封面主标题可按 `1.2x–1.4x` 放大）。
- **三档行高律**：权威主标题紧 `1.12–1.24` ｜ 正文与洞察 `1.48` ｜ 表格与图表注释 `1.30–1.40`。
- **中英文字距分离律**：中文正文与常规标题字距保持 **`0`**；负字距仅用于英文大标题与等宽数字。

```css
/* 直接挂 class，不手敲散装字号与行高 */
.t-hero    { font: 600 60px/1.08 var(--font-display); }
.t-display { font: 600 44px/1.12 var(--font-display); }
.t-h1      { font: 600 28px/1.24 var(--font-display); }
.t-h2      { font: 600 20px/1.30 var(--font-body); }
.t-h3      { font: 600 16px/1.35 var(--font-body); }
.t-body    { font: 400 14px/1.48 var(--font-body); }
.t-caption { font: 400 12px/1.40 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 600 11px/1.30 var(--font-mono); letter-spacing: 0.06em; color: var(--muted-fg); }
```

---

## 3. 空间模数、材质血统与焦点克制

- **4px 空间模数**：所有 `padding / gap / margin` 必须是 `4px` 的整数倍（推荐：页面留白 `36px 48px`、板块间隙 `20px`、表头下粗线 `2px solid var(--fg)`）。
- **材质与层级（写死）**：**全站 `0px` 零圆角、零投影、零渐变、零左侧粗彩条**；依靠大面积纯白纸面、极细 `1px` 水平线与深海蓝表头建立秩序。
- **构图几何原语（纯正咨询纸面骨架）**：
  - **咨询页眉页脚夹心结构**：顶部两行内 Action Title + 2px 深海蓝通栏横线，底部极细 1px 灰线 + `Source:` 数据来源脚注，中间严守零圆角证据区；
  - **Exhibit 编号主图 + 右侧 Key Takeaway 窄栏**：左侧 68% 为带 `Exhibit 1:` 编号的瀑布桥/堆叠柱/四象限精密图表，右侧 32% 用 1px 竖线隔出无底色洞察条，绝不画四边圆角卡片；
  - **经典细线战略矩阵**：深海蓝实心表头 + 水平细灰线 + 推荐列淡蓝底锚定，用直角秩序取代盒子堆砌；
  - **配套影像画风**：克制极简，仅封面/章节页可用低饱和建筑或宏观城市实拍，内页以纯白纸面精密图表与矩阵为主。
- **视觉克制**：深海蓝 `#051C2C` 管骨架，电光蓝 `#2251FF` 全页仅用于 **1–2 处**核心结论数字或焦点系列；全页对比度统一 **≥ 4.5:1**。
- **图表血统**：MECE 拆解与严谨量化优先（瀑布桥、堆叠柱、四象限、细线矩阵为高频主力）；直接标注数值、去冗余网格与 3D；状态色 `--ok / --danger` 按**业务利弊**映射；SVG 内可见配色与字体一律使用 `var(--...)`（仅 `<mask>` 内显隐黑白值豁免）。
- **反直觉微规律（神似密码）**：
  - **绝对 `0px` 零圆角**：卡片、按钮、标签、表头全部锐利直角，绝不用圆角软化咨询报告的严肃感。
  - **大标题克制字重（衬线 `600` 而非超粗黑）**：权威来自字号跨度与大留白，而非嘶吼式的粗黑字体。
  - **双蓝严格分权**：深海蓝 `#051C2C` 做主墨与结构底色，电光蓝 `#2251FF` 只点亮最核心的 1–2 个数据焦点。
  - **极简水平线替代装框**：优先用顶部 `2px` 深海蓝线 + 底部 `1px` 浅灰线分隔逻辑，少画封闭四边盒子。

---

## 4. 动效物理红线

- 极度克制：仅动 `opacity / transform`（`150–220ms`，无弹跳）；董事会汇报与打印留档以静态直出为主，`body.export-mode` 零动效残留。

---

## 5. 文案语感（Voice）与禁忌

- **句式与节奏**：**金字塔原理、结论先行、MECE 穷尽**；每页主标题直接给出可验证的战略判断，正文按“论点 + 量化证据 + 业务含义”组织。
- **用词倾向**：客观、冷静、定量、结构化——精确交代基期、口径、假设前提与敏感性边界。
- **禁忌腔调**：严禁情绪化感叹号、严禁营销吹捧（如“史诗级、颠覆行业、全面领先”），绝不省略影响结论的限定条件。
- **正反短例**：*不好*：“东南亚市场潜力巨大，值得大力投入” → *好*：“东南亚增速较欧美高 18 个百分点，建议将 65% 新增预算倾斜至前 3 大核心国。”
- **视觉禁忌**：严禁圆角卡片/胶囊按钮、严禁投影与渐变、严禁卡片/标题左侧粗彩条（`border-left`）、严禁把多个无关柱子全涂电光蓝。

> *配套视觉预览卡*：[preview.html](preview.html)

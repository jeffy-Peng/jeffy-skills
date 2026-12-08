# Patagonia / Arc'teryx · 硬核山野纪实风

> **一句话定位**：以**高海拔自然实拍大片**为主视觉支柱，配未漂白地形图砂岩纸（`#F4F1EA`）、岩壁暗黑（`#141A17`）、高山冷杉绿（`#24523A`）与信号陶橙（`#A33D1E`），把始祖鸟的冷峻机能感与 Patagonia 的实地环保纪实感融为一套可复用的户外视觉语法。  
> **适用场合**：户外/运动品牌提案、文旅目的地与徒步线路画报、环保/ESG 实地报告、自然地理科普与装备测评 PPT/海报  
> **禁用场合**：强促销电商大促、高频金融交易终端、赛博暗黑软件 UI  
> **字体来源**：`hybrid`（跨平台零安装自动加载 `Inter + JetBrains Mono + Noto Sans SC` Webfont，离线无感回落系统字体）  
> **风格旋钮（1–10）**：版式变化度 `6` ｜ 动效克制度 `2` ｜ 信息密度 `4`

---

## 1. 种子色与数学派生律（严禁在 `:root` 之外写任何裸色号）

```css
:root {
  /* 种子表面与文字（未漂白地形图砂岩纸 + 砾石辅助块 + 岩壁深墨） */
  --bg: #F4F1EA;             --fg: #141A17;            /* 岩壁深墨，砂岩底 16.0:1 */
  --surface: #EAE5D9;        --surface-fg: #141A17;    /* 砾石辅助块，微弱纸面分层 */
  --muted-fg: #4B544E;                                 /* 风化板岩灰，砂岩底 6.9:1 / 砾石底 6.1:1 */
  --accent: #A33D1E;         --accent-fg: #F4F1EA;     /* 户外信号陶橙，砂岩底 5.6:1 / 砾石底 5.1:1 */
  --accent-hover: #873015;
  --border: color-mix(in srgb, var(--fg) 16%, transparent);

  /* 纯粹自然摄影与未漂白纸面质感，全面禁装饰渐变、禁玻璃与投影 */
  --expressive: none;

  /* 状态种子色（按砂岩底校准，均保证对比度 ≥4.5:1） */
  --ok: #1E603B;             --warn: #964B00;          --danger: #A61C1C;

  /* 分类种子色板（高山冷杉绿主导自然数据，信号陶橙点睛焦点，冰川蓝/赭石/板岩灰托底） */
  --chart-1: #24523A;        --chart-2: #A33D1E;
  --chart-3: #2C5675;        --chart-4: #8F5A14;       --chart-5: #4B544E;

  /* 跨平台字体栈（硬朗机能无衬线 + 等宽地理/装备参数铭牌） */
  --font-display: "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-body: "Inter", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: "JetBrains Mono", "SF Mono", Consolas, Menlo, monospace;

  /* 4px 基准模数与硬朗装备水洗标微圆角 */
  --unit: 4px;
  --radius-sm: 2px;          --radius-md: 4px;         --radius-pill: 9999px;
  --line-thin: 1px;          --line-strong: 2px;
  --dur-fast: 160ms;         --dur-base: 240ms;
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
}
```

- **跨平台零安装 Webfont 引入（推荐放 `<head>`，联网生效、离线自动回落）**：
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=JetBrains+Mono:wght@500;600&family=Noto+Sans+SC:wght@400;600;700&display=swap" />
```
- **派生律（永不穷举灰阶或色阶）**：
  - 全出血摄影图的文字侧定向压暗（Scrim）：`linear-gradient(90deg, color-mix(in srgb, var(--fg) 84%, transparent) 0%, color-mix(in srgb, var(--fg) 42%, transparent) 52%, transparent 100%)`；
  - 暗色大片上的浅色次要文字：`color-mix(in srgb, var(--bg) 82%, transparent)`；
  - 地形图等高线或弱辅助线：`color-mix(in srgb, var(--fg) 10%, transparent)`。

---

## 2. 影像与摄影主导法则（始祖鸟 / Patagonia 的视觉灵魂）

这套风格**不是纯文字卡片风格**，核心靠**真实自然与户外实拍大片**撑起气场：

1. **视觉占比铁律**：整套 PPT/画报中，至少 **40%–60%** 的页面应采用 `L-05` 摄影主导版式：
   - **封面 / 章节过渡页**：必须用 **100% 全出血高海拔实拍大片**（雪山岩壁、暴风雪山脊、冰川垭口、丛林溪谷），画面主体偏一侧，文字侧叠加单向深墨压暗（Scrim），直接落反白大字 + 信号陶橙铭牌 + 地理坐标。
   - **核心叙事 / 装备实测页**：优先用 **左右对开画报（左 45–50% 全高无边框实拍图 + 右 50–55% 未漂白砂岩纸正文与数据）**，图片与纸面之间利落切齐，不加圆角、不加阴影、不加白边画框。
2. **摄影调性约束**：
   - **要**：自然阴天/侧逆光、冷峻岩灰与冷杉绿基调、大环境衬托微小人物的比例震撼感（Scale）、面料水珠/花岗岩碎石/冰雪肌理等真实细节；可轻微统一压低饱和度（`filter: contrast(1.05) saturate(0.85)`）。
   - **禁**：高饱和蓝天滤镜、棚拍白底抠图、夸张 HDR、带明显商业摆拍微笑的素材图。
3. **图文并存安全底线**：文字落在照片上时，严禁直接把字贴在亮雪地或亮云层上——必须走定向 Scrim 压暗，或给角落坐标标牌垫 `color-mix(in srgb, var(--fg) 76%, transparent)` 半透明深底。

---

## 3. 无断档字阶、中英文字距与可直接挂用的排版类

- **允许字号白名单（px）**：`11, 12, 14, 16, 20, 28, 44, 64`（大字号海报级山野主标题 + 紧凑装备参数表）。
- **三档行高律**：硬朗大标题紧 `1.06–1.16` ｜ 正文舒展 `1.50` ｜ 坐标/装备铭牌 `1.30–1.38`。
- **中英文字距分离律**：中文正文与常规标题字距保持 **`0`**；英文大写坐标与参数铭牌用 `+0.08em` 宽字距强化始祖鸟水洗标/吊牌质感。

```css
/* 直接挂 class，不手敲散装字号与行高 */
.t-hero    { font: 700 64px/1.08 var(--font-display); letter-spacing: -0.02em; }
.t-display { font: 700 44px/1.12 var(--font-display); letter-spacing: -0.015em; }
.t-h1      { font: 700 28px/1.20 var(--font-display); }
.t-h2      { font: 700 20px/1.30 var(--font-display); }
.t-h3      { font: 600 16px/1.36 var(--font-body); }
.t-body    { font: 400 14px/1.50 var(--font-body); }
.t-caption { font: 400 12px/1.38 var(--font-body); color: var(--muted-fg); }
.t-mono    { font: 600 11px/1.30 var(--font-mono); letter-spacing: 0.08em; color: var(--muted-fg); }
```

---

## 4. 空间模数、材质血统与反直觉微规律

- **4px 空间模数**：所有 `padding / gap / margin` 必须是 `4px` 的整数倍（推荐：常规页留白 `36px 48px`、全出血图页 `0` 留白由内层承担 `36px 48px`、顶部分隔粗线 `2px solid var(--fg)`）。
- **材质与层级（写死）**：**零阴影、零毛玻璃、零消费级大圆角、零左侧粗彩条**；靠“深色全出血大片 ↔ 浅色未漂白砂岩纸”的明暗节奏交替建立电影级呼吸感。
- **反直觉微规律（神似密码）**：
  - **绝不用纯白 `#FFFFFF`**：未漂白再生纸 `#F4F1EA` 搭配岩壁深墨 `#141A17`，才能压住户外大片的粗粝感，一用纯白立刻滑回普通企业 PPT。
  - **2px–4px 硬朗装备铭牌**：像冲锋衣内侧压胶水洗标与地形图图例一样棱角分明，绝不用 16px+ 圆角。
  - **等宽地理与机能参数眉标**：固定使用 `50°56'S · 73°01'W`、`ELEV 3,050M`、`3L GORE-TEX PRO · 365G` 建立硬核实地可信度。
  - **粗黑水平标尺代替封闭盒子**：浅色信息页优先用顶部 `2px solid var(--fg)` + 底部 `1px` 细线切分模块，不画多余四边卡片框。

---

## 5. 文案语感（Voice）与禁忌

- **句式与节奏**：**直白、克制、带风沙感**——像真正带队走过这条线的领队或装备工程师在写实测报告，少形容词、多实测硬参数。
- **用词倾向**：落到海拔、风级、静水压、克重、可修补性与真实取舍（如“为减重 120g 取消腋下拉链，高强度爬升易结露”）。
- **禁忌腔调**：严禁矫情文艺腔（“诗与远方、治愈心灵、逃离都市”）与电商大促口号（“全网爆款、史低折扣”）。
- **视觉禁忌**：严禁霓虹色与科技蓝渐变、严禁大圆角卡片、严禁厚重投影、严禁把白字直接贴在未压暗的亮雪地上。

> *配套视觉预览卡*：[preview.html](preview.html)

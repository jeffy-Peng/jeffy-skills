# 海报 / 战报 / 信息长图模式工作流（modes/poster.md）

## 1. 标准 `#jeffy-manifest` Schema（与 `inspect.mjs` 1:1 对齐）

```json
{
  "mode": "poster",
  "submode": "key-visual",
  "design": "riso",
  "canvas": "1080x1440",
  "title": "2026 城市咖啡节主视觉海报"
}
```
- `submode` 枚举：`key-visual`（活动/品牌主视觉，强 3 秒钩子） ｜ `infographic`（长图深度信息图，允许 `1080xauto`）。（纯单张无版面数据图/架构图让渡 `diagram-design`/`architecture-map`。）

## 2. 渠道画幅、安全区与印刷声明

| 渠道场景 | 推荐 `data-size` | 安全区与裁切红线 |
|---|---|---|
| 小红书 / 竖版招贴 | `1080x1440`（3:4） | 四周文字安全内边距 `≥20px`；多张轮播用多个 `[data-canvas]` 配 `--all-pages` 批量导出 |
| 朋友圈 / 手机全屏海报 | `1080x1920`（9:16） | 底部预留 `160px`、右侧预留 `96px` 避让平台 UI 按钮 |
| 公众号头图 | `900x383` | 核心主标题与视觉主体必须落在中央 **`383x383`** 1:1 分享裁切安全区内 |
| 信息长图 / 深度战报 | `1080xauto` | 超 `16384px` 时 `export.mjs` 自动安全降倍或分段输出 `.part1.png/.part2.png` |
| A4 单页印刷简报 | `794x1123` | **Web sRGB 预警**：高饱和 `riso`/`mckinsey` 送印转 CMYK 易偏色，印刷交付须预留 `3mm`（~36px@300DPI）出血留白 |

## 3. 100% 静态零交互与三层视觉权重

1. **静态零交互硬门禁**：严禁可执行 `<script>`、内联 `on*` 事件、`<input>/<select>`、运行中 `@keyframes` 动画与内部 `overflow: auto/scroll` 滚动条（`inspect.mjs` 豁免 `<script type="application/json" id="jeffy-manifest">` 与 `data-jeffy-runtime="svg-helpers"`）。
2. **3 秒钩子 + 三层权重**：
   - 第一层（3 秒定睛）：主标题或英雄数字挂 `[data-poster-hero]`（全画布最多 `≤2` 处，字号受风格与画布短边 `≤22%` 约束，避免撑爆 `900x383`）；
   - 第二层（核心证据）：1 张清晰主视觉图或 `chart-gen.mjs` 预编译高反差图表；
   - 第三层（行动锚点）：时间/地点/二维码/来源脚注（视觉 CTA 胶囊用 `<div>` 而非 `<button>`）。
3. **无素材安全红线**：
   - **严禁伪造假 SVG 二维码**：用户未提供真实二维码图片时，只放带 `data-placeholder="qr"` 的虚线占位框并注明“【此处替换正式活动二维码】”（`inspect.mjs` 输出 `UNREPLACED_PLACEHOLDER` 提醒，`--strict` 阻断上线）；
   - **严禁 CSS `background-image` / SVG `<image>` 藏裂图**；无实拍图时走确定性几何/等高线构图，严禁编造 URL 或盗链图床。

## 4. 构建与验收命令

基于 `snippets/poster-shell.html` 编写，复杂图表先跑 `chart-gen.mjs`，再闭环验收：
```bash
node <SKILL_ROOT>/scripts/inspect.mjs <poster.html> --mode poster --shot <preview.png>
node <SKILL_ROOT>/scripts/export.mjs <poster.html> <poster.png> --scale=2
```

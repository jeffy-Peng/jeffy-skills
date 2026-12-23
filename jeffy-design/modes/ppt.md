# PPT 演示文稿模式工作流（modes/ppt.md）

> **优先级铁律**：受众与消费模式 > 媒介结构 > 风格语感（Keynote 演讲型豁免 `huawei`/`mckinsey` 的长 Action Title 强制要求）。

## 1. 标准 `#jeffy-manifest` Schema（≤12 行，与 `inspect.mjs` 1:1 对齐）

```json
{
  "mode": "ppt",
  "design": "huawei",
  "lang": "zh-CN",
  "title": "Q4 核心架构升级与降本复盘",
  "consumptionMode": "hybrid",
  "evidenceTier": "open",
  "coreQuestion": "能否在 2 季度内把核心交易运维成本压降 30%？",
  "ask": "批准 180 万双活底座预算与 3 人专项编制",
  "facts": [{ "id": "F01", "value": "32%", "source": "2026Q3 运维年报 P14" }],
  "pages": [{ "id": "p01", "rhythm": "anchor", "claim": "双活底座已验证可降本 32%" }]
}
```

## 2. 路由与单一高杠杆停点

- **A 路（新建）**：
  - **精雕档（默认）**：开放/模糊选题先做 ≤2 次快速摸底，交 1 页纸提案（核心问题 + 风格选择理由 + 取证级别 + 逐页 Claim + “默认交付交互 HTML + 矢量 PDF；如需 `.pptx` 二次编辑请告知转交 `ppt-master`”），拍板后端到端交付。
  - **极速档**：用户已给完整大纲、核心数据与风格（或明言“直接出稿”），跳过停点直出。
- **B 路（局部改稿）**：若单文件未保留 `slides/` 源码，先用 `build-deck.mjs --unpack` 拆回再局部修页；同步更新关联 `data-fact` 与讲稿数字，避免改图忘改字。
- **C 路（跨媒介复用）**：从已有 PPT 衍生海报/原型时沿用 `manifest.facts` 与风格，仅按目标媒介重构版面。

## 3. 分级取证协议（杜绝伪造与偷懒逃逸）

- **`evidenceTier: "open"`（开放行业/市场选题）**：关键数据优先核验一手源（财报/官方公告/监管数据）并做 1 轮反证检索；**离线/无检索工具环境**严禁编造最新数据或画伪定量图，须显式标 `[待核验]` 并降级为定性逻辑图。
- **`evidenceTier: "internal"`（内部私有经营数据）**：以用户提供材料为 L1 一手源，不强搜公网，但须核对分项总计与基期勾稽；若原数自相矛盾须标 `[数据勾稽异常]` 提示用户，严禁静默篡改。
- **`evidenceTier: "conceptual"`（纯概念/愿景演讲）**：豁免 `facts` 强量化，但若正文出现 `≥3` 处具体数值/百分比/年份趋势断言，`inspect.mjs` 会触发 `TIER_MISCLASSIFICATION` 告警。
- **口径锁定**：跨页复用的核心数字用 `<span data-fact="F01">32%</span>` 锚定（摘要四舍五入可加 `data-approx`），`inspect.mjs` 自动验跨页一致性。

## 4. 版式秩序与仅需记住的 4 个核心属性

1. **`data-canvas` + `data-size="1280x720"`**：默认 16:9；支持 `1024x768`（4:3）、`720x1280`（竖屏）等动态画幅，壳体自动同步 `@page`。
2. **`data-rhythm="anchor|dense|breathing"`**：控制全册视觉节奏——`anchor`（封面/章首/封底）、`dense`（证据与图表页）、`breathing`（大留白金句过渡，全册 `≤35%`、连续 `≤2` 页、字数 `≤90`）。
3. **`data-step`**：按需用于复杂架构/结论分步揭晓，导出态自动展开全显。
4. **`data-fact="F01"`**：锁定跨页关键数字。

- **长稿构建**：>4 页 PPT 默认分块写 `slides/p01.html..` 并用 `build-deck.mjs` 组装（支持 `{{page}}`/`{{total}}` 自动页码）；高密财务三张表采用“主线摘要表（≤6 行 × 6 列）+ 附录全表”；双语 PPT 设 `"lang": "en"` 或降密 25% 防折行爆版；复杂几何图（饼/环/雷达/瀑布/桑基/甘特）用 `<figure class="jd-chart" data-chart='...'>` 由 `chart-gen.mjs` 预编译。
- **演讲稿契约**：只写在每页内部 `<aside class="speaker-notes">`（纯文本分段），重在过渡过门与台下补充，避免与屏上文字复读 `>65%`。

## 5. 交付与 8 行硬清单

- **默认分层交付**：对外转发交付 **矢量 PDF + 逐页高清 PNG**（微信/飞书/邮件零拦截），单文件 HTML 作本机演讲原稿；按需 `--clean-client` 出客户纯净副本（剥离内部讲稿与反证）或 `--with-notes` 出讲稿版 PDF。
- **交付前 8 行核对清单**：
  1. `manifest.design` / `evidenceTier` / `pages` 准确无误，无 `Thank You` 空洞封底；
  2. 全册每页核心数字与 `data-fact` / 讲稿完全一致；
  3. 复杂几何图走 `chart-gen.mjs` 预编译，无手算歪图；
  4. 无外链图床与本机未内联绝对路径（分享前跑 `--inline-local-images`）；
  5. `node <SKILL_ROOT>/scripts/inspect.mjs <deck.html> --shot <preview.png>` 返回 `issues: []`；
  6. 审阅 `telemetry`（`avgChars` / `estSpeakMinutes` / `noteOverlapPct` / `fontFallback`）；
  7. 逐页肉眼复核 `1x` 截图（纯文本环境如实声明仅完成结构化遥测自审）；
  8. `export.mjs` 导出矢量 PDF 与逐页 PNG 且通过双源页数与中文文本校验。

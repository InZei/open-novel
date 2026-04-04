# Novel Workbench Skill Design

## 1. 目标

本文档定义一套适用于 `Claude Code`、`Codex` 这类内置模型 Agent 的小说创作 Skill 包。

该 Skill 的目标不是再包装一层模型调用，而是把小说创作过程变成一套可执行、可校验、可同步、可回滚的项目工作流，使宿主 Agent 能直接在本地工作区内完成：

- 立项
- 结构规划
- 章节规划
- 场景拆分
- 草稿生成
- 局部重写
- 连续性检查
- POV 检查
- 时间线检查
- 伏笔维护
- 结构化状态同步
- 交付导出

一句话概括：

**Novel Workbench 不是一个“带模型的小说工具”，而是一套“让通用 Coding Agent 能像维护工程项目一样维护小说项目”的 Skill + Tools 设计。**

## 2. 设计原则

### 2.1 不内置模型

Skill 不负责模型配置、模型路由和 API Key 管理。`Claude Code`、`Codex` 本身已经具备模型能力，Skill 只提供：

- 工作流约束
- 目录结构约定
- 本地工具
- 参考规范

### 2.2 文件优先

对 Skill 版本而言，文件系统是主工作区，优先选择：

- Markdown 作为正文与设定载体
- JSON 作为结构化 ledger
- 报告文件作为检查结果

不强绑定 SQLite，降低部署门槛。

### 2.3 Agent 负责创作，工具负责收束

宿主 Agent 负责：

- 理解需求
- 生成结构
- 写正文
- 修订文本

脚本工具负责：

- 初始化项目
- 读取与汇总上下文
- 校验一致性
- 维护 ledger
- 生成报告
- 应用 patch

### 2.4 强制工作流，不允许任意跳步

为了避免 Agent 退化成普通聊天写作，Skill 需要施加硬约束：

- 不允许无 patch 直接覆盖正式稿
- 不允许跳过关键一致性检查后将章节晋升为正式状态
- 不允许新增设定后不进入 ledger
- 不允许绕过 revision 与状态记录机制

### 2.4.1 双层工作流

Skill 不应把所有写作任务都压进同一条重链路。更合理的模式是双层工作流：

#### 创作层

目标：

- 先让人类与模型顺畅写出内容
- 允许利用长上下文直接完成章节或片段创作
- 允许粗稿、实验稿、即兴写作

特点：

- `Context Bundle` 和 `scene cards` 是推荐项，不是每次都强制
- 允许 `quick_draft_mode`
- 允许先写正文，再反向补结构化信息

#### 规范层

目标：

- 把内容安全纳入项目系统
- 补齐 card、ledger、report、revision、状态变更

特点：

- 对正式章节启用更严格的检查与门禁
- 对结构化状态、设定同步、修订记录做硬约束
- 只有通过规范层，章节才能从粗稿晋升为稳定稿

### 2.5 工具链基线

Skill 的脚本实现建议统一采用：

- 开发语言：`TypeScript`
- 发布形态：`JavaScript`
- 运行时：`Node.js`

原因：

- `Claude Code`、`Codex` 这类环境对 Node CLI 更自然
- 文件系统、JSON、Markdown、diff、schema 校验在 Node 生态中足够成熟
- 相比 Python 虚拟环境，Node skill 的分发成本更低
- TypeScript 能保证 schema、report、ledger 结构的类型一致性

约束：

- Skill 运行时只要求 `Node.js`，不要求用户单独配置 Python
- 仓库可保留 `src/**/*.ts` 作为开发源文件
- 实际被宿主 Agent 调用的入口放在 `scripts/*.js`
- 输出必须稳定为 JSON 或 Markdown，不依赖 REPL 或交互式进程

### 2.6 当前范围假设

MVP 默认面向：

- 单作者
- 单工作区
- 串行创作流程

并行批次、多人协同、复杂冲突合并不是第一阶段目标。

## 3. Skill 包定位

Skill 名称建议为：

`novel-workbench`

适用场景：

- 新建小说项目
- 规划故事与章节
- 编写或重写章节
- 审核小说文本的逻辑与风格问题
- 同步手动修改后的正文与设定
- 维护人物、时间线与伏笔账本
- 导出可交付稿件

不适用场景：

- 单纯闲聊式“帮我写一段短文”
- 不需要项目结构的即兴文本生成
- 不关心一致性和可维护性的随手草稿

## 4. Skill 包目录结构

推荐目录如下：

```text
novel-workbench/
├── package.json
├── tsconfig.json
├── SKILL.md
├── agents/
│   └── openai.yaml
├── src/
│   └── tools/
│       ├── init_project.ts
│       ├── inspect_project.ts
│       ├── chapter_context.ts
│       ├── create_chapter_card.ts
│       ├── create_scene_cards.ts
│       ├── apply_patch.ts
│       ├── sync_from_draft.ts
│       ├── extract_canon.ts
│       ├── check_continuity.ts
│       ├── check_pov.ts
│       ├── check_timeline.ts
│       ├── check_foreshadowing.ts
│       ├── check_style_metrics.ts
│       ├── report_progress.ts
│       ├── backfill_scene_cards.ts
│       ├── rollback_to_revision.ts
│       └── export_manuscript.ts
├── scripts/
│   ├── init_project.js
│   ├── inspect_project.js
│   ├── chapter_context.js
│   ├── create_chapter_card.js
│   ├── create_scene_cards.js
│   ├── apply_patch.js
│   ├── sync_from_draft.js
│   ├── extract_canon.js
│   ├── check_continuity.js
│   ├── check_pov.js
│   ├── check_timeline.js
│   ├── check_foreshadowing.js
│   ├── check_style_metrics.js
│   ├── report_progress.js
│   ├── backfill_scene_cards.js
│   ├── rollback_to_revision.js
│   └── export_manuscript.js
├── references/
│   ├── workflow.md
│   ├── file-layout.md
│   ├── schemas.md
│   ├── style-rules.md
│   └── review-rubric.md
└── assets/
    └── templates/
        ├── novel.yaml
        ├── premise.md
        ├── chapter-card.md
        ├── scene-card.md
        ├── character-sheet.md
        ├── world-rule.md
        ├── timeline.json
        ├── foreshadowing.json
        ├── characters.json
        └── chapters.json
```

说明：

- `SKILL.md` 负责约束 Agent 的工作方式
- `src/tools/` 是 TypeScript 开发源文件
- `scripts/` 是实际发布给宿主 Agent 调用的 JavaScript 入口
- `references/` 提供按需加载的规范
- `assets/templates/` 提供初始化模板

## 5. 小说项目目录设计

Skill 作用的目标项目建议采用以下结构：

```text
my-novel/
├── novel.yaml
├── bible/
│   ├── premise.md
│   ├── themes.md
│   ├── style-guide.md
│   ├── world.md
│   ├── changelog.md
│   ├── characters/
│   ├── factions/
│   ├── items/
│   └── locations/
├── outline/
│   ├── arcs.md
│   ├── timeline.md
│   └── chapters/
│       ├── ch001.md
│       ├── ch002.md
│       └── ...
├── drafts/
│   ├── ch001_draft.md
│   ├── ch002_draft.md
│   └── ...
├── reports/
│   ├── continuity/
│   ├── pov/
│   ├── timeline/
│   ├── foreshadowing/
│   └── progress/
└── .novel/
    ├── context_bundles/
    ├── ledgers/
    ├── state.json
    ├── revisions/
    └── runs/
```

## 6. 为什么优先选择 JSON Ledger

为了让 Skill 尽可能适配不同宿主环境，建议初版用 JSON ledger 代替数据库。

推荐结构：

```text
.novel/
  context_bundles/
  ledgers/
    characters.json
    timeline.json
    foreshadowing.json
    chapters.json
    items.json
    world_rules.json
  state.json
  revisions/
  runs/
```

优点：

- 无数据库依赖
- 直接可 diff
- 易于通过 Git 管理
- 宿主 Agent 可直接读取
- 跨平台迁移成本低

后续如果项目规模扩大，再将 ledger 升级为 SQLite。

## 6.1 Context Bundle 机制

随着章节增长，宿主 Agent 不能依靠长对话自然记住前文。为避免上下文漂移，Skill 应引入只读的 `Context Bundle`。

推荐路径：

```text
.novel/context_bundles/ch005.json
```

示例结构：

```json
{
  "prev_summary": "第4章：主角潜入A城，与线人B接头，发现C组织监控网络。",
  "active_characters": [
    {
      "id": "char_003",
      "location": "A城暗巷",
      "mood": "警惕"
    }
  ],
  "pending_foreshadowing": [
    "B提到的黑匣子尚未回收",
    "C组织监控频率异常"
  ],
  "timeline_anchor": "11月12日 23:40",
  "style_snippet": "多用短句、环境白描、避免心理独白"
}
```

规则：

- `chapter_context.js` 负责生成或刷新 Context Bundle
- 生成 Bundle 前必须先对章节卡、timeline、ledger 做 source preflight
- Agent 写正式章节前应优先读取当前章 Bundle
- Bundle 默认由脚本生成，Agent 只读不手改
- 写完章节后，通过 `extract_canon.js` 与 `sync_from_draft.js` 将新增事实回写 ledger

说明：

- 对长上下文模型而言，Bundle 是上下文收束器，不是每次写作的唯一入口
- 在 `quick_draft_mode` 下，可以先写正文，后补 Bundle 与结构化同步

## 6.2 状态门禁与轻量状态机

仅靠 `SKILL.md` 的文本约束不够，Skill 还需要脚本级门禁。

推荐路径：

```text
.novel/state.json
```

示例结构：

```json
{
  "current_step": "drafting",
  "locked_chapter": "ch003",
  "last_check": "2026-04-04T10:00:00Z",
  "validation_status": {
    "ch003": "pending"
  }
}
```

约束：

- 所有写操作脚本执行前必须读取 `state.json`
- 章节锁冲突时必须拒绝写入
- `validation_status` 为 `fail` 或 `critical` 时，不允许推进章节状态
- `apply_patch.js`、`sync_from_draft.js`、`extract_canon.js` 都应在成功后更新状态
- 可选配 Git hook、`justfile` 或 `Makefile`，但这些属于外围编排，不是 Skill 核心依赖

## 7. SKILL.md 设计

`SKILL.md` 必须非常清晰，重点不是“解释小说理论”，而是“约束 Agent 如何执行”。

### 7.1 Frontmatter

建议：

```yaml
---
name: novel-workbench
description: Use this skill when the user wants to plan, write, revise, check, sync, or export a novel project as a structured workspace with chapter cards, scene cards, ledgers, reports, and reviewable draft changes. Use it for premise design, chapter planning, scene planning, draft writing, continuity review, POV checks, timeline checks, foreshadowing tracking, canon sync, and manuscript export.
---
```

### 7.2 SKILL.md 主体结构

建议包含以下章节：

1. `When To Use`
2. `Hard Rules`
3. `Default Workflow`
4. `Task Routing`
5. `Writing Rules`
6. `Review Rules`
7. `References To Load`
8. `Output Contract`

### 7.3 Hard Rules

必须明确写死以下约束：

- 不允许无 patch 直接覆盖正式稿
- 不允许跳过 `check_*.js` 校验；存在 `fail` 或 `critical` 结果时，不允许推进章节状态
- 不允许由 Agent 直接覆盖 `drafts/` 或 `bible/`，必须走 `apply_patch.js`
- 用户手动编辑 `drafts/` 是允许的，但之后必须先跑 `sync_from_draft.js`
- 不允许手动编辑 `.novel/ledgers/`，ledger 只能由脚本事务更新
- 正式章节在晋升前至少必须跑 `check_pov.js` 和 `check_continuity.js`
- 用户手改正文后必须先跑 `sync_from_draft.js`
- 新增设定、新增状态、新伏笔必须进入 `.novel/ledgers/`
- 新增或修改人物、地点、规则后，必须运行 `extract_canon.js`
- 任意 `critical` 级问题都必须生成修复 patch，并在应用后重跑校验
- 当输入不足时，先补 card 和 outline，不允许硬编世界观
- `quick_draft_mode` 只能写入 `sandbox` 或 `rough` 状态，不允许直接晋升为正式章节
- 正式章节默认要求 `chapter_context.js` 和章节卡；`quick_draft_mode` 可后补
- `scene cards` 在正式化阶段为强推荐项；在 `quick_draft_mode` 下可后补

### 7.4 Default Workflow

标准流程应区分创作层与规范层。

#### 创作层默认流程

1. `init_project`
2. `inspect_project`
3. 选择 `chapter_context` 或 `quick_draft_mode`
4. Agent 写正文或片段
5. 如有需要，局部 rewrite

#### 规范层默认流程

1. `create_chapter_card`
2. `create_scene_cards` 或 `backfill_scene_cards`
3. `check_pov`
4. `check_timeline`
5. `check_continuity`
6. Agent 修订
7. `apply_patch`
8. `extract_canon`
9. `sync_from_draft`
10. `report_progress`

### 7.5 Task Routing

自然语言请求应自动映射为对应工具链：

- “帮我规划前三章” -> `inspect_project` + `create_chapter_card`
- “写第一章” -> 优先 `chapter_context` + 写作；如果目标是正式稿，再补 `create_scene_cards` + 检查 + `apply_patch`
- “把这章写得更克制” -> `chapter_context` + rewrite + `check_pov` + `apply_patch`
- “检查设定逻辑” -> `check_continuity` + `check_timeline`
- “同步我手改的正文” -> `sync_from_draft` + `extract_canon`
- “还有哪些伏笔没收” -> `check_foreshadowing`
- “我先随手写一点，别管卡片” -> `quick_draft_mode` + `backfill_scene_cards`
- “把这一章退回上一个稳定版本” -> `rollback_to_revision`

## 8. agents/openai.yaml 设计

该文件只提供 UI 元数据，不涉及模型配置。

建议内容：

```yaml
display_name: Novel Workbench
short_description: Plan, write, revise, and maintain a novel project as a structured workspace.
default_prompt: Help me work on a novel project using chapter cards, scene cards, ledgers, and reviewable draft changes.
```

## 9. References 设计

### 9.1 workflow.md

用于说明小说项目的标准操作流程，建议包含：

- 从 0 到 1
- 单章写作
- 单章重写
- 手改后的同步
- 全局一致性检查
- 导出成稿

### 9.2 file-layout.md

用于说明项目目录与每个路径的职责。

### 9.3 schemas.md

用于定义核心文件与 ledger 结构，是最重要的 reference 之一。应覆盖：

- `novel.yaml`
- `outline/chapters/chXXX.md`
- scene cards
- `.novel/ledgers/characters.json`
- `.novel/ledgers/timeline.json`
- `.novel/ledgers/foreshadowing.json`
- `.novel/ledgers/chapters.json`

此外应增加：

- 对每个 ledger 提供明确的 JSON Schema
- 每个 ledger 文件增加 `_schema_version`
- schema 变更需要有升级路径，不允许静默漂移
- 所有读写 ledger 的脚本在提交前必须执行 schema 校验
- schema 校验错误必须返回具体路径和字段级错误信息

### 9.4 style-rules.md

用于定义写作阶段的硬规则：

- 潜台词
- 感官锚点
- POV 限制
- 去塑料感策略
- 节奏控制
- 对白约束

### 9.5 review-rubric.md

用于定义检查与审稿维度：

- `pov_integrity`
- `continuity`
- `timeline_coherence`
- `subtext_quality`
- `sensory_immersion`
- `exposition_control`
- `foreshadowing_health`

### 9.6 status-model.md

用于定义章节状态机、draft level 和回滚规则。建议覆盖：

- `sandbox`
- `rough`
- `solid`
- `polished`
- `locked`
- `archived`

并明确晋升规则：

- `sandbox`: 即兴实验，不入 canon，不要求完整 card 或 bundle
- `rough`: 可读粗稿，允许结构未补全，允许存在 `major`
- `solid`: 已补齐关键结构信息，已通过主要检查，不允许 `critical`
- `polished`: 完成主要检查与修订，不允许 `critical` 或未处理的 `major`
- `locked`: 暂停编辑，仅允许通过回滚或显式解锁进入修改
- `archived`: 历史版本或冻结卷宗，不再进入日常工作流

晋升原则：

- `sandbox -> rough`: 只要求文本成形并记录 revision
- `rough -> solid`: 必须完成结构补齐，并通过主要检查
- `solid -> polished`: 必须完成主要问题修复，并通过风格与节奏复审

### 9.7 severity-model.md

用于定义检查问题的严重性级别。建议至少采用：

- `critical`
- `major`
- `minor`

规则：

- `critical`: 阻断章节晋升，必须修复并复检
- `major`: 可保留在 `rough`，但不能晋升 `polished`
- `minor`: 只提示，不阻断

## 10. 核心工具设计

以下脚本构成完整闭环。

### 10.1 `init_project.js`

作用：

- 初始化项目目录
- 写入模板文件
- 初始化 ledger

示例：

```bash
node scripts/init_project.js --root /path/to/book --title "北临科技园" --language zh-CN
```

### 10.2 `inspect_project.js`

作用：

- 汇总项目现状
- 给 Agent 提供下一步建议

输出建议：

- 已有章节
- 缺失的章节卡
- 空草稿
- 未同步 ledger 的章节
- 过期报告
- 推荐下一步
- 当前章节锁
- 当前 draft level
- `quick_draft_mode` 是否开启

### 10.3 `chapter_context.js`

这是 Skill 最关键的入口。

作用：

- 为指定章节收束创作所需上下文
- 防止 Agent 乱扫整个项目

输入：

- `chapterCode`
- `goal`
- `--quick-draft`

输出：

- 当前章节卡
- 相邻章节摘要
- 相关角色
- 相关时间线事件
- 相关伏笔
- 风格约束
- POV 约束
- 推荐读取文件列表
- `context_manifest.json`
- `.novel/context_bundles/<chapter>.json`

要求：

- Bundle 由脚本生成，不依赖 Agent 自由总结
- 生成前必须执行 source preflight，检查 chapter card、ledger、timeline 是否缺关键字段
- 输出中必须包含上一章摘要、活跃角色、未回收伏笔、时间锚点和风格片段
- 对正式章节，Bundle 是强推荐前置输入；对 `quick_draft_mode`，可后补

### 10.4 `create_chapter_card.js`

作用：

- 生成章节卡骨架

建议字段：

- `chapter_code`
- `chapter_goal`
- `conflict`
- `pov`
- `emotional_start`
- `emotional_end`
- `ending_hook`
- `must_include`
- `must_avoid`
- `canon_dependencies`
- `draft_level`

### 10.5 `create_scene_cards.js`

作用：

- 将章节拆解为场景卡

建议字段：

- `scene_id`
- `purpose`
- `surface_goal`
- `hidden_intent`
- `subtext_pressure`
- `sensory_anchor`
- `pacing_tag`
- `pov`
- `entry_state`
- `exit_state`

### 10.6 `apply_patch.js`

作用：

- 安全应用草稿更新
- 生成 revision 快照

要求：

- 支持 `--dry-run`
- 保存 old/new 内容
- 记录摘要
- 防止误覆盖
- 应用后更新 `.novel/state.json` 与章节 `draft_level`
- 应用后自动触发一次最小校验复跑

### 10.7 `sync_from_draft.js`

作用：

- 在用户或 Agent 手改正文后，同步结构化状态

输出建议：

- 新增事实
- 冲突事实
- 待确认变更
- 可选输出 Markdown 审阅版摘要

### 10.8 `extract_canon.js`

作用：

- 从章节文本中抽取结构化内容

抽取对象：

- 新角色
- 角色状态变化
- 关系变化
- 时间线事件
- 新道具
- 新规则
- 新伏笔

要求：

- 输出写入前必须通过 schema 校验
- 输出中必须标明来源章节与来源 revision
- 写入 `bible/` 相关内容时，必须追加更新 `bible/changelog.md`

### 10.9 `check_continuity.js`

作用：

- 检查设定与叙事一致性

原则：

- 脚本负责生成结构化审计报告，不负责文学修复
- Agent 负责读取报告并生成 patch
- patch 应用后必须自动或显式重跑检查，形成 `check -> report -> fix -> verify` 闭环

检查项：

- 人设冲突
- 世界规则冲突
- 道具状态冲突
- 章节之间信息不一致
- 结构化 ledger 与正文不一致

报告建议结构：

```json
{
  "status": "fail",
  "issues": [
    {
      "type": "timeline_conflict",
      "severity": "critical",
      "location": "drafts/ch003_draft.md:12",
      "msg": "ch001 记录时间为 11/10，但 ch003 开头写为 11/09",
      "suggested_fix_prompt": "将 ch003 首段时间改为 11/11 或调整 ch001 的时间记录"
    }
  ]
}
```

人类可读输出：

- 支持 `--human-readable`
- 生成 `reports/continuity/<chapter>.md`
- 用自然语言概括问题、严重性与建议修复方向
- 问题必须带 `critical / major / minor` 级别

### 10.10 `check_pov.js`

作用：

- 专门检查 POV 泄漏

检查项：

- 直接写出他人内心
- 写出 POV 不可能知道的信息
- 旁白越权
- POV 情绪线是否突变且缺乏过渡

输出要求：

- 统一采用与 `check_continuity.js` 一致的结构化报告格式
- 至少包含 `status`、`issues`、`severity`、`location`、`suggested_fix_prompt`
- 支持 `--human-readable`

### 10.11 `check_timeline.js`

作用：

- 检查时间相关逻辑

检查项：

- 日期顺序
- 地点切换
- 伤病恢复周期
- 消息传播时差
- 角色位置冲突

输出要求：

- 统一采用结构化审计报告
- 必须标注时间锚点来源与冲突来源
- 支持 `--human-readable`

### 10.12 `check_foreshadowing.js`

作用：

- 维护伏笔账本

检查项：

- 已埋未收
- 已收未埋
- 重复埋设
- payoff 太弱
- 伏笔遗忘
- 伏笔埋设是否过于直白或过于隐没

输出要求：

- 必须列出 open threads
- 必须区分“尚未回收”与“逻辑上已断裂”
- 伏笔强度评估只作为提示项，不作为硬阻断
- 支持 `--human-readable`

### 10.13 `check_style_metrics.js`

作用：

- 生成轻量风格指标报告

指标建议：

- 句长分布
- 对话占比
- 段落长度分布
- 明显解释性词频

约束：

- 这是软指标工具，不应单独阻断章节推进
- 其结果应进入 `report_progress.js`，作为项目基线偏离提示

### 10.14 `report_progress.js`

作用：

- 输出项目进度仪表盘

内容：

- 当前卷/章进度
- 主角弧线推进
- 主冲突推进
- 关键关系推进
- backlog
- 各章节 `draft_level`

### 10.15 `backfill_scene_cards.js`

作用：

- 在 `quick_draft_mode` 后，根据粗稿反向补齐 scene cards

约束：

- 只能用于 `sandbox` 或 `rough` 状态的章节
- 回填后必须重新执行 `chapter_context.js`
- 回填后必须至少重跑 `check_continuity.js` 与 `check_pov.js`
- 回填结果不能直接证明粗稿正确，只能作为反向结构化草案

### 10.16 `rollback_to_revision.js`

作用：

- 将指定章节回退到某个 revision

要求：

- 必须保留当前版本快照
- 回退后必须刷新 `state.json`
- 回退后必须重新标记 `validation_status`

### 10.17 `export_manuscript.js`

作用：

- 导出交付稿

建议支持：

- 单章
- 单卷
- 全书
- 纯正文
- 正文加标题
- 保留章节摘要
- 目录生成
- Markdown / txt 两种基础导出格式

## 11. JSON Ledger 结构建议

### 11.1 `characters.json`

```json
{
  "_schema_version": 1,
  "characters": [
    {
      "id": "linwan",
      "name": "林晚",
      "role": "protagonist",
      "traits": [],
      "current_state": {},
      "relationships": {}
    }
  ]
}
```

### 11.2 `timeline.json`

```json
{
  "_schema_version": 1,
  "events": [
    {
      "id": "ev_ch001_01",
      "chapter": "ch001",
      "sequence": 1,
      "summary": "林晚将立项材料送交陈主任",
      "participants": ["linwan", "chen_zhuren"]
    }
  ]
}
```

### 11.3 `foreshadowing.json`

```json
{
  "_schema_version": 1,
  "threads": [
    {
      "id": "fz_001",
      "setup_chapter": "ch001",
      "setup": "陈主任突然提到沈屹",
      "payoff_chapter": null,
      "status": "open"
    }
  ]
}
```

### 11.4 `chapters.json`

```json
{
  "_schema_version": 1,
  "chapters": [
    {
      "code": "ch001",
      "status": "drafting",
      "draft_level": "rough",
      "pov": "linwan",
      "last_synced_revision": "rev_0001"
    }
  ]
}
```

## 12. 标准工作流

### 12.1 从 0 到 1

1. 运行 `init_project`
2. Agent 生成 `premise.md`
3. Agent 生成 `arcs.md`
4. 运行 `create_chapter_card` 批量生成前 3-5 章
5. 运行 `report_progress`

### 12.2 写一章

1. 运行 `inspect_project`
2. 视目标选择 `chapter_context` 或 `quick_draft_mode`
3. 如果目标是正式稿，再运行 `create_scene_cards`
4. Agent 编写草稿
5. 运行 `check_pov`
6. 运行 `check_timeline`
7. 运行 `check_continuity`
8. Agent 根据结构化报告生成修订 patch
9. 运行 `apply_patch`
10. 重跑最小校验确认状态转绿
11. 运行 `extract_canon`
12. 运行 `report_progress`

### 12.3 `quick_draft_mode`

用于保留即兴创作空间。

规则：

1. 允许在 `sandbox` 或 `rough` 状态下先写粗稿
2. 允许暂时缺少完整 scene cards
3. 写完后必须运行 `backfill_scene_cards`
4. 回填后必须重新跑 `chapter_context`、`check_pov`、`check_continuity`
5. 只有在补齐结构化信息后，章节才能晋升为 `solid`

### 12.4 重写一章

1. 运行 `chapter_context`
2. Agent 执行局部 rewrite
3. 运行 `check_pov`
4. 运行 `check_continuity`
5. 运行 `apply_patch`
6. 运行 `sync_from_draft`

### 12.5 用户手改后的同步

1. 运行 `sync_from_draft`
2. 运行 `extract_canon`
3. 运行 `check_continuity`

### 12.6 回滚到稳定版本

1. 运行 `rollback_to_revision`
2. 刷新章节状态与 revision 指针
3. 重跑最小检查

### 12.7 全局审查

1. 运行 `check_continuity`
2. 运行 `check_timeline`
3. 运行 `check_foreshadowing`
4. 运行 `check_style_metrics`
5. 运行 `report_progress`

## 13. 写作规则

Skill 需要强制 Agent 遵守以下文本规则：

- 关键场景必须存在 `surface_goal` 与 `hidden_intent`
- 关键场景必须至少有一个感官锚点
- 关键场景建议有 `pacing_tag`
- POV 必须被视为硬约束
- 优先动作、停顿、环境反馈，不优先解释性独白
- 对白不应直接把潜台词说破
- 长段解释优先改写为行为、回避、误导、沉默

## 14. 审稿规则

Skill 应要求 Agent 在 review 时优先关注：

- POV 是否越权
- POV 情绪线是否连贯
- 时间线是否冲突
- 角色状态是否漂移
- 世界规则是否被破坏
- 伏笔是否断裂
- 对白是否太直白
- 情绪推进是否成立
- exposition 是否过量
- 风格指标是否明显偏离项目基线

## 15. 自然语言触发意图

以下请求应自然触发本 Skill：

- “初始化一个悬疑长篇项目”
- “规划前三章”
- “写第一章”
- “把这章写得更冷、更克制”
- “给这章增加潜台词”
- “检查 POV 有没有污染”
- “同步我刚手改的正文”
- “还有哪些伏笔没收”
- “导出第一卷正文”

用户不需要记工具名，Skill 负责将自然语言映射为工具链。

## 16. MVP 建议

第一阶段不必一次做完整套工具，建议先落最小闭环：

- `package.json`
- `tsconfig.json`
- `init_project.js`
- `inspect_project.js`
- `chapter_context.js`
- `create_chapter_card.js`
- `create_scene_cards.js`
- `apply_patch.js`
- `sync_from_draft.js`
- `check_continuity.js`
- `references/schemas.md`

这批基础文件已经足够支持：

- 项目初始化
- 基础规划
- 单章写作
- 局部修改
- 草稿应用
- 基础同步
- 连续性审查

第二阶段再补：

- `extract_canon.js`
- `check_pov.js`
- `check_timeline.js`
- `check_foreshadowing.js`
- `check_style_metrics.js`
- `report_progress.js`
- `rollback_to_revision.js`
- `export_manuscript.js`
- `.novel/state.json` 的门禁脚本
- `.novel/context_bundles/` 的自动生成与刷新
- `quick_draft_mode` 与 `backfill_scene_cards.js`

## 17. 总结

`novel-workbench` Skill 的核心思想是：

- 模型不再由 Skill 提供
- 创作判断由宿主 Agent 完成
- 小说项目由工作流、目录、ledger、patch 和报告约束
- 本地工具负责提供“上下文收束 + 状态维护 + 安全应用 + 一致性检查”的能力

最终目标不是做一个“更会写小说的聊天框”，而是做一个真正适合 `Claude Code`、`Codex` 使用的小说项目操作系统。

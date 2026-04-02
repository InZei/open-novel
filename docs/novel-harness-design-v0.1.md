# Novel Harness Overall Design v0.1

## 1. 文档目标

本设计文档定义的不是“一个会写小说的聊天框”，而是一套面向长篇创作的本地工作台系统：

- 把小说视为可浏览、可修改、可回滚、可审计的工程项目
- 把写作过程拆成可执行的阶段化流水线，而不是一次性吐出长文
- 让 Agent 只能通过 Harness 在受控边界内读文件、查数据库、产出补丁
- 让用户通过 CLI 和 Desktop Client 协作式推进故事，而不是被动接收单次生成结果

本版在上一稿基础上重点强化四类能力：

- 文学质感控制：潜台词、感官锚点、POV 限制不再是软建议，而是结构化约束
- 长篇可扩展性：上下文预算、排序、分页和缓存进入 Runtime 主链路
- 修订体验：Patch 存储与富文本 Diff 渲染明确分层，避免前端体验退化成行级红绿块
- Prompt 演进闭环：为后续模型切换、风格调整、回归验证预留本地 Eval Pipeline

---

## 2. 产品定义

### 2.1 核心定位

产品形态定义为：

**Novel Generate Harness = CLI + Desktop Client + Local Runtime + Structured Memory + Reviewable Patch**

它是小说生产工作台，不是纯聊天产品。

### 2.2 关键价值

用户可以像维护代码仓库一样维护小说项目：

- 初始化一个小说工作区
- 从 premise、promise、主冲突逐步推进到卷、幕、章节
- 在创作过程中持续维护角色状态、时间线、伏笔与设定一致性
- 基于 diff 审查 AI 修改，而不是直接接受整章覆盖
- 在沙盒和 canon 之间安全切换

### 2.3 默认交互哲学

系统的默认流程不是：

`用户提问 -> 模型直接输出大段正文`

而是：

`用户提出任务 -> Runtime 裁剪上下文 -> Agent 生成计划/补丁 -> Client 展示语义 diff -> 用户确认 -> 落盘 + 同步结构化状态`

---

## 3. 设计原则

### 3.1 工程原则

- 文件系统是用户可见工作区
- SQLite 是结构化真相层
- 语义索引是非结构化记忆层
- Agent 不直接写文件和数据库
- 任何正文变更都必须以 patch/revision 的形式审查和记录

### 3.2 文学原则

- 好看优先于“解释完整”
- 对话必须允许角色说一套、想一套、图一套
- 场景描写不能长期退化为纯视觉说明书
- 主视角限制是硬约束，不允许无意识滑向上帝视角

### 3.3 运行原则

- 先做最小必要读取，再做生成
- 先做局部 patch，再考虑大段重写
- 先做报告和候选修复，再做自动写回
- 先保留可回滚证据，再执行应用

---

## 4. 面向小说的生产流程

### 4.1 阶段 0：立项与故事承诺

目标：先明确“这是什么故事”，而不是先写正文。

产出物：

- `premise`
- `story promise`
- `emotional promise`
- `genre`
- `tone`
- `audience`
- `core conflict`

系统行为：

- 只问少量高价值问题
- 记录暂定假设和未定项
- 生成可审查的项目初稿

### 4.2 阶段 1：故事引擎与主轴设计

目标：明确故事如何持续推进。

产出物：

- 主角欲望 / 缺陷 / 代价
- 对抗力量
- 推进机制
- 升级逻辑
- 高潮落点
- 全书级情绪曲线

系统行为：

- `Director` 与 `Architect` 拆解骨架
- 显式定义 arc 级情绪基调与节奏策略
- 暂时只创建最必要的角色和规则
- 其余设定推迟到相关章节前再补齐

### 4.3 阶段 2：长程结构拆分

目标：把故事从想法变成章节生产计划。

产出物：

- 卷 / 幕 / arc 结构
- 章节级时间线
- 章节任务
- 信息揭示顺序
- 反转 / 爽点 / 高潮分布
- 章节情绪目标与节奏锚点

系统行为：

- 生成可滚动修订的章节卡片
- 记录角色、冲突、关键道具、线索
- 记录 POV、情绪起点、情绪终点、结尾钩子
- 不要求开局规划完整本书，可只规划前 5-10 章

### 4.4 阶段 3：增量设定构建

目标：设定与角色卡随着创作逐步补完。

产出物：

- 角色卡
- 势力卡
- 地点 / 道具 / 世界规则条目
- Voice 约束
- POV 约束

系统行为：

- 新角色首次登场前补齐最低必要设定
- 新道具和新世界规则进入结构化层
- 角色状态按章节增量更新
- Voice 约束在写作阶段作为硬提示注入

### 4.5 阶段 4：章节生产

目标：让每一章都有稳定、可审查、可回滚的写作链路。

单章流程：

1. `Director` 生成上下文预算计划
2. Runtime 按预算提取 outline、canon、timeline、retrieval 片段
3. `Architect` 生成 chapter brief
4. `Architect` 生成 scene plan，并显式写入潜台词、感官锚点、POV 限制
5. `Writer` 生成草稿或局部 patch
6. `Continuity` 执行一致性、POV 泄漏、时间线和状态检查
7. `Editor` 执行去解释化、节奏收紧、对白修订
8. `Librarian` 抽取新增事实和状态变化
9. Runtime 生成 patch、数据库候选变更和审查视图
10. 用户确认后应用

### 4.6 阶段 5：修订与审校

目标：像改代码一样局部修订，而不是整书重写。

支持任务：

- 调整文风
- 提前冲突
- 压缩解释
- 重写对白
- 补伏笔
- 强化人物动机
- 收紧节奏
- 加强感官沉浸

默认优先级：

- 段落级 patch
- 场景级 patch
- 章节级 patch

### 4.7 阶段 6：一致性与项目维护

目标：在长篇推进中防止设定漂移和叙事漏损。

需要检测：

- 年龄与时间线冲突
- 世界规则冲突
- 人设漂移
- 道具状态冲突
- 伏笔未回收
- 情绪与节奏目标偏差
- POV 污染
- 潜台词丢失导致的对白直白化

---

## 5. 文学质感控制系统

这一节是 v0.1 的新增重点。系统不仅要“写对”，还要尽量“写得像小说”。

### 5.1 潜台词机制

AI 对话最常见的问题是过度直白。为此，`scene plan` 必须支持双层约束：

- `surface_goal`：角色表面上在谈什么
- `hidden_intent`：角色真正试图达成什么
- `subtext_pressure`：这段对话的拉扯强度
- `disclosure_limit`：本场景允许暴露到什么程度

示例：

- `surface_goal = 讨论晚饭安排`
- `hidden_intent = 试探对方是否背叛`

执行要求：

- `Architect` 在关键场景生成 `Surface vs Intent` 卡片
- `Writer` 必须依据该卡片生成对白
- `Editor` 负责检查对白是否变成“把潜台词直接说出来”
- `Continuity` 负责检查潜台词是否与人物当前目标状态矛盾

### 5.2 感官锚点机制

默认视觉描写很容易把场景写平。为此，章节与场景需要显式指定感官焦点：

- `sensory_focus_primary`
- `sensory_focus_secondary`
- `sensory_anchor_notes`
- `sensory_avoidance`

例子：

- 主焦点：底舱的霉味
- 次焦点：金属摩擦的刺耳声
- 避免：再写一次“灯光昏暗”

执行要求：

- `chapter brief` 必须至少包含 1 个主感官锚点
- `scene plan` 中高压场景建议增加第二感官锚点
- `Editor` 负责检查草稿是否只剩视觉描述

### 5.3 POV 限制与上帝视角污染检查

指定了 POV 之后，系统必须把 POV 限制视作硬约束，而不是文风提示。

新增检查项：

- 当前 POV 角色能否看见该信息
- 当前 POV 角色能否听见该信息
- 当前 POV 角色能否合理推出该结论
- 旁白是否越权给出其他角色的内心事实

执行方式：

- `chapter_arcs` 和 `scene_cards` 中显式记录 `pov_character`
- `Writer` 在生成时加载 `pov_visibility_rules`
- `Continuity` 新增 `omniscient_leak` 检查类型
- 一旦命中，优先产出局部 patch，将客观越权表述改成 POV 可感知表述

### 5.4 去塑料感编辑策略

`Editor` 除了常规修辞修订，还要执行以下审查：

- 减少模板化比喻
- 减少解释性心理独白
- 减少对白中的信息灌输
- 优先保留动作、停顿、环境反应和回避式表达

---

## 6. 用户协作方式

### 6.1 交流原则

- 一次只问少量关键问题
- 优先基于现有项目做合理推断
- 推断必须进入 run artifact
- 输出必须可接受、可拒绝、可追溯

### 6.2 典型协作模式

#### 模式 A：从 0 到 1

```bash
novel init my-book
novel plan premise
novel plan arc 1
novel plan chapters 1-8
```

#### 模式 B：逐章推进

```bash
novel write chapter 12
novel check consistency
```

#### 模式 C：局部修改

```bash
novel edit drafts/ch012_draft.md
```

用户可以提出：

- 把冲突前置
- 保留情节但写得更冷峻
- 压缩解释密度
- 强化潜台词
- 检查是否有 POV 污染

#### 模式 D：沙盒 / 漫游

```bash
novel brainstorm scene
novel sandbox chapter 12
```

沙盒模式约束：

- 默认不写入 canon
- 产物进入 `.novel/runs/` 的隔离目录
- 只能通过显式确认把内容或事实合并回主线

### 6.3 人工确认节点

默认需要确认：

- 改写正文
- 改写设定文件
- 合并 sandbox 结果
- 更新 canon facts
- 自动修复一致性冲突

默认可自动执行：

- 扫描项目
- 检索上下文
- 生成计划
- 生成检查报告

---

## 7. 工作区结构

建议工作区：

```text
novel-project/
  novel.yaml
  bible/
    premise.md
    themes.md
    world.md
    style-guide.md
    characters/
    factions/
    items/
    locations/
  outline/
    arcs.md
    timeline.md
    chapters/
      ch001.md
      ch002.md
  drafts/
    ch001_draft.md
    ch002_draft.md
  reports/
    consistency/
    revisions/
    evals/
    run-logs/
  .novel/
    state.sqlite
    embeddings/
    runs/
    cache/
```

约束：

- Markdown 是主工作区
- SQLite 是结构化真相层
- `.novel/embeddings/` 存本地语义索引
- `.novel/runs/` 存本次执行的上下文、产物、补丁和报告

---

## 8. 技术架构

### 8.1 技术栈

- Runtime: Node.js + TypeScript
- CLI: Node.js CLI
- Client: React + Vite
- Database: SQLite
- Retrieval: SQLite + 本地语义索引
- Markdown AST: `remark` / `mdast` / `unist`
- Rich Diff Rendering: `remark` + 自定义 prose diff mapper
- Config: YAML

### 8.2 模块划分

```text
packages/
  core/        领域模型、workspace、db、retrieval、harness、agent orchestration
  cli/         命令行入口
  ui-protocol/ 客户端与 runtime 的审查协议
apps/
  desktop/     小说 IDE
docs/
  novel-harness-design-v0.1.md
```

### 8.3 Runtime 分层

#### Core

负责：

- 工作区扫描
- 文件读写边界
- SQLite 持久化
- 上下文预算与检索路由
- Run 生命周期管理
- Patch 生成与应用
- Agent 编排
- 模型适配与缓存

#### CLI

负责：

- 解析命令
- 展示计划、报告摘要和变更概览
- 调用 core runtime

#### Desktop Client

负责：

- 项目树
- 编辑器
- 上下文面板
- 富文本 diff 预览
- 任务日志
- patch 接受 / 拒绝 / 拆分

---

## 9. Agent 架构

### 9.1 Director

职责：

- 解析用户任务
- 选择工作流
- 决定要读哪些文件和数据库切片
- 规划调用哪些 Agent
- 生成上下文预算计划

### 9.2 Architect

职责：

- premise、arc、chapter structure
- 信息揭示顺序
- 冲突和高潮编排
- chapter brief 与 scene plan
- 为场景注入潜台词、感官锚点、POV 约束

### 9.3 Writer

职责：

- 生成正文或局部重写
- 控制 POV、语气、节奏
- 执行 Voice 约束
- 按 `Surface vs Intent` 生成对白

### 9.4 Librarian

职责：

- 从正文抽取结构化事实
- 更新人物状态、时间线、道具状态、伏笔状态
- 对用户手改内容生成反向同步建议

### 9.5 Continuity

职责：

- 比对正文与数据库
- 检查时间线、世界规则、人设冲突
- 检查 `omniscient_leak`
- 检查场景目标与实际文本偏差

### 9.6 Editor

职责：

- 处理风格、节奏、对白密度
- 执行 `show, don't tell` 修订
- 去除直白潜台词暴露
- 增强感官锚点和动作表达

### 9.7 Critic

可选。

职责：

- 对单章或 arc 做质量评估
- 给出结构性建议
- 不直接落盘正文

### 9.8 Judge

新增可选角色。

职责：

- 服务本地 Eval Pipeline
- 对基准场景输出进行打分
- 不参与正式写作链路

---

## 10. Harness 运行模型

Harness 是唯一受控执行边界。

### 10.1 Agent 禁止直接做的事

- 直接改文件
- 直接写数据库
- 直接覆盖整章且不提供 patch
- 绕过上下文预算加载整个项目

### 10.2 Agent 允许做的事

- 请求读取文件
- 请求查询数据库
- 请求语义检索
- 请求生成计划
- 生成候选 patch
- 生成结构化变更建议
- 生成报告和风险说明

### 10.3 标准运行链路

1. 接收任务
2. 加载项目配置
3. 生成上下文预算计划
4. 执行结构化检索和语义检索
5. 构造 chapter brief / edit brief
6. 调用 Agent 链路
7. 收集 patch、facts、report
8. 写入 run artifacts
9. 生成审查视图
10. 用户确认
11. 应用变更并记录 revision

---

## 11. 上下文预算与检索路由

这是长篇可落地性的关键深水区。

### 11.1 设计目标

中后期项目中，SQLite 与向量记忆都会迅速膨胀。系统不能把所有命中的资料直接塞给模型，否则会同时损失成本、速度和注意力质量。

### 11.2 Budget Controller

`Director` 需要产出一个硬预算计划：

- `token_budget_total`
- `token_budget_system`
- `token_budget_instructions`
- `token_budget_structured_context`
- `token_budget_retrieval_context`
- `token_budget_examples`
- `token_budget_response`

### 11.3 Context Ranking

检索结果必须排序和淘汰，至少使用以下维度：

- `task_relevance_score`
- `chapter_distance_score`
- `entity_overlap_score`
- `recency_score`
- `canonical_priority`
- `novelty_penalty`

基本策略：

- 同时命中当前章节角色与当前冲突的内容优先
- 最近 1-3 章的事实优先于远古背景说明
- 确定事实优先于风格示例
- 重复表达合并，不重复注入

### 11.4 Context Paging

上下文不应一次性灌入。建议支持分页：

- Page A：当前任务的硬约束
- Page B：最近章节的动态状态
- Page C：与当前冲突直接相关的语义片段
- Page D：风格或 Voice 示例

如果预算不足，裁剪顺序建议为：

1. 先裁掉冗余示例
2. 再裁掉低分召回
3. 最后才压缩结构化硬事实

### 11.5 Retrieval Artifact

每次运行都应输出 `context_manifest.json`，记录：

- 选了哪些文件和数据库切片
- 为什么选它们
- 每项内容的 token 估计
- 哪些候选内容因为预算被丢弃

这能让用户和开发者理解模型“看到了什么，没看到什么”。

---

## 12. 模型引擎配置设计

系统必须支持不同模型、API Key、Base URL 和 Agent 路由策略。

### 12.1 设计原则

- 支持多供应商
- 支持 OpenAI 兼容接口
- 支持按 Agent 角色分配模型
- 支持项目级和用户级覆盖
- 支持本地模型与云端模型混用

### 12.2 配置优先级

1. CLI 参数
2. 项目级 `novel.yaml`
3. 用户级 `~/.open-novel/engines.yaml`
4. 环境变量默认值

### 12.3 用户级引擎配置示例

```yaml
providers:
  openai-main:
    adapter: openai-compatible
    model: gpt-5.4-mini
    baseUrl: https://api.openai.com/v1
    apiKeyEnv: OPENAI_API_KEY
    timeoutMs: 60000

  anthropic-main:
    adapter: anthropic
    model: claude-sonnet-4.5
    apiKeyEnv: ANTHROPIC_API_KEY
    timeoutMs: 60000

  local-vllm:
    adapter: openai-compatible
    model: Qwen/Qwen3-32B
    baseUrl: http://127.0.0.1:8000/v1
    apiKey: local-dev-key
    timeoutMs: 120000

defaults:
  director: openai-main
  architect: openai-main
  writer: anthropic-main
  continuity: openai-main
  editor: local-vllm
```

### 12.4 项目级路由示例

```yaml
project:
  title: 北境灰烬
  language: zh-CN

engines:
  roles:
    director: openai-main
    architect: openai-main
    writer: anthropic-main
    librarian: openai-main
    continuity: openai-main
    editor: local-vllm
    judge: openai-main

  policies:
    allowFallback: true
    redactSecretsInLogs: true
    maxRetries: 2
```

### 12.5 安全策略

- API Key 优先走环境变量或系统安全存储
- 不把明文 Key 写入 run log
- 对 `Authorization`、`apiKey`、敏感查询参数统一脱敏

---

## 13. 数据设计

### 13.1 三层存储模型

#### 文件系统

适合存放：

- 正文
- 大纲
- 世界观说明
- 风格指南
- 角色卡
- 报告

#### SQLite

适合存放：

- 角色状态
- 时间线事件
- 伏笔
- 道具状态
- 章节状态机
- 修订记录
- 上下文预算元数据
- Voice 与 POV 约束

#### 语义索引

适合存放：

- 最近正文片段
- 关键场景
- 氛围段落
- 隐晦伏笔

### 13.2 推荐表

#### `runs`

- `run_id`
- `task_type`
- `user_goal`
- `status`
- `created_at`
- `selected_agents`
- `artifact_path`
- `context_budget_plan`

#### `revisions`

- `revision_id`
- `run_id`
- `applied_at`
- `changed_files`
- `summary`

#### `canon_facts`

- `fact_id`
- `fact_type`
- `subject`
- `attribute`
- `value`
- `confidence`
- `source_file`
- `source_run`

#### `timeline_events`

- `event_id`
- `chapter_code`
- `sequence_index`
- `summary`
- `involved_characters`
- `source_file`

#### `character_states`

- `character_id`
- `chapter_code`
- `physical_state`
- `emotional_state`
- `goal_state`
- `relationship_delta`
- `knowledge_state`

#### `character_voices`

- `character_id`
- `lexical_style`
- `sentence_rhythm`
- `formality_level`
- `signature_expressions`
- `taboo_phrases`
- `sarcasm_profile`
- `exposition_tolerance`
- `notes`

#### `items`

- `item_id`
- `owner`
- `status`
- `last_seen_chapter`

#### `foreshadowing`

- `thread_id`
- `setup_chapter`
- `setup_text`
- `payoff_chapter`
- `status`

#### `chapter_arcs`

- `chapter_code`
- `pov_character`
- `emotional_start`
- `emotional_end`
- `pacing_profile`
- `tension_curve`
- `ending_hook`
- `sensory_focus`
- `subtext_density_target`
- `pov_guardrail_level`

#### `scene_cards`

新增。用于让场景级文学约束结构化落地：

- `scene_id`
- `chapter_code`
- `scene_index`
- `pov_character`
- `surface_goal`
- `hidden_intent`
- `subtext_pressure`
- `sensory_focus_primary`
- `sensory_focus_secondary`
- `entry_state`
- `exit_state`

#### `chapters`

- `chapter_code`
- `status`
- `locked_by`
- `locked_at`
- `base_revision_id`
- `last_synced_at`

#### `eval_benchmarks`

新增。用于本地评估：

- `benchmark_id`
- `scenario_name`
- `prompt_fixture`
- `reference_traits`
- `enabled`

#### `eval_runs`

新增。用于记录评测结果：

- `eval_run_id`
- `benchmark_id`
- `candidate_label`
- `judge_model`
- `score_json`
- `created_at`

---

## 14. Patch / Diff 机制

这一节回答核心问题：Patch / Diff 应该由后端做完还是由前端本地做完？

### 14.1 结论

推荐采用**混合方案**：

- 后端负责生成规范化 patch、变更锚点和可回滚 revision
- 前端负责基于 Markdown AST / 富文本节点做本地渲染级 diff

这比“全后端渲染”或“全前端推断”都更稳。

### 14.2 为什么不选纯后端方案

如果后端直接把高亮好的 JSON 片段传给前端，会有三个问题：

- 前端失去根据当前编辑器状态二次重排的能力
- 一旦 Markdown 解析器或编辑器节点模型升级，旧 diff 协议会迅速脆弱
- 很难兼顾回滚所需的底层 patch 与展示所需的细粒度语义视图

### 14.3 为什么不选纯前端方案

如果只把新草稿全文交给客户端本地比较，也有三个问题：

- 无法把“被接受的修改”稳定沉淀为 revision
- 不利于 CLI 和 Desktop 共享统一审查协议
- 会把关键语义对齐和变更归属逻辑推给多个客户端实现，导致口径分裂

### 14.4 混合方案的协议设计

后端输出：

- 原始 unified patch
- 文件级 change set
- 段落 / 句子 / span 锚点
- 变更类型
- 置信度与风险提示
- revision 元数据

前端执行：

1. 将旧文和新文都解析成 Markdown AST
2. 对 block 节点先做对齐
3. 对段落节点再做句子级 / 词组级 diff
4. 将后端锚点映射回编辑器节点
5. 以 prose-friendly 的方式展示替换、插入、删除

### 14.5 推荐的传输结构

```json
{
  "filePath": "drafts/ch012_draft.md",
  "baseRevisionId": "rev_1024",
  "patchFormat": "unified",
  "patchText": "...",
  "semanticAnchors": [
    {
      "blockId": "p_18",
      "oldText": "他立刻承认自己害怕。",
      "newText": "他摸了摸杯沿，没有接话。",
      "changeKind": "rewrite",
      "intent": "reduce_explicitness"
    }
  ],
  "renderHints": {
    "preferredGranularity": "phrase",
    "parser": "mdast"
  }
}
```

### 14.6 失败回退策略

当 AST 对齐失败时：

- 第一层回退到段落级 diff
- 第二层回退到句子级纯文本 diff
- 最后一层才回退到传统 unified diff

这样既保留工程可靠性，也尽量保住用户体验。

---

## 15. CLI 设计

建议命令树：

```bash
novel init
novel open
novel inspect
novel plan premise
novel plan arc
novel plan chapters
novel brainstorm scene
novel sandbox
novel write chapter
novel edit <file>
novel rewrite <file> --selection
novel check consistency
novel eval run
novel sync chapter
novel sync bible
novel diff
novel apply
novel rollback
novel engines list
novel engines test
novel export
```

新增重点命令：

### `novel eval run`

对基准场景批量跑候选 prompt 或模型路由，并生成打分报告。

### `novel sandbox`

进入不写 canon 的隔离创作模式。

### `novel sync chapter`

当用户手改正文后，重新抽取事实并提示同步结构化层。

---

## 16. 客户端设计

客户端应是“小说 IDE”，不是聊天窗口。

### 16.1 必要面板

#### Project Tree

展示：

- 设定
- 大纲
- 章节
- 草稿
- 报告

#### Editor

支持：

- 手动编辑
- 选区改写
- 局部任务发起

#### Context Panel

展示本次任务实际使用的上下文：

- 当前章摘要
- 涉及角色
- 时间线节点
- 相关设定
- 相关伏笔
- 语义召回片段
- 预算占用

#### Diff Panel

展示：

- 文件差异
- 句子级 / 词组级正文修订
- 数据库变更摘要
- 风险点

#### Task Log

展示：

- 读取了哪些文件
- 查询了哪些数据库内容
- 做了哪些语义召回
- 调用了哪些 Agent / 模型
- 哪些内容因预算被丢弃
- 哪些地方存在不确定性

### 16.2 状态机与锁

章节至少包含：

- `Drafting`
- `Reviewing`
- `Canon`
- `Revising`
- `Sandboxed`

约束：

- `Canon` 默认只读
- 用户显式发起 `novel rewrite` 后才进入 `Revising`
- `Sandboxed` 内容默认不参与 canon continuity
- 运行中的写作任务必须声明章节锁
- 若章节已被用户手动编辑或其他 run 占用，Runtime 必须拒绝隐式覆盖

---

## 17. 核心工作流

### 17.1 新建故事

1. 初始化项目
2. 采集 premise、genre、tone、audience
3. 生成第一版 story engine
4. 生成前若干章计划
5. 创建最必要的角色与世界规则

### 17.2 写一章

1. 读取章节卡
2. 生成上下文预算
3. 读取角色、时间线、伏笔、物品状态
4. 语义召回近期氛围段落和相关场景
5. 生成 chapter brief，固定情绪曲线、节奏锚点、POV、感官焦点
6. 生成 scene plan，固定 `Surface vs Intent`
7. 生成草稿
8. 执行 continuity、omniscient leak、去解释化审查
9. 生成 patch 和数据库更新建议
10. 用户确认
11. 应用修改

### 17.3 改一章

1. 用户指定文件或选区
2. `Director` 判断最小上下文范围
3. `Writer` / `Editor` 生成最小补丁
4. `Continuity` 做局部校验
5. 展示富文本 diff 与数据库摘要
6. 用户确认

### 17.4 全局一致性检查

1. 扫描正文、设定、大纲
2. 对照结构化数据库
3. 输出冲突报告
4. 标注是否涉及 `omniscient_leak`、人物漂移、伏笔断裂
5. 默认不直接改正文

### 17.5 用户手动修改后的反向同步

1. Runtime 监听文件变化或显式执行 `novel sync chapter`
2. `Librarian` 重新抽取结构化事实
3. 与 SQLite 当前状态做 diff
4. 向用户展示“正文变化 -> 数据库变化”的同步建议
5. 用户确认后更新结构化真相层

### 17.6 沙盒 / 漫游创作

1. 用户发起 `novel brainstorm` 或 `novel sandbox`
2. `Director` 只加载必要背景，不强绑定当前大纲
3. `Writer` 生成片段、对白实验或平行版本
4. `Librarian` 提取候选新设定
5. 用户决定是否合并回主线

---

## 18. 本地评估管线

这是为 prompt 调参和模型替换准备的质量闭环。

### 18.1 目标

当 `Writer` 或 `Editor` 的提示词、模型路由、上下文裁剪策略变化时，系统需要知道它是变好了还是变差了。

### 18.2 Benchmark 组成

建议准备 5-10 个固定测试场景，例如：

- 激烈争吵
- 平淡告别
- 高压审讯
- 克制的告白
- 危机前的日常场景

每个基准场景应包含：

- 输入上下文
- 明确的风格目标
- 潜台词要求
- POV 约束
- 禁止项

### 18.3 Judge 指标

建议由独立 Judge 模型给出结构化评分：

- `voice_consistency`
- `subtext_quality`
- `sensory_immersion`
- `pov_integrity`
- `dialogue_redundancy`
- `prose_sharpness`
- `exposition_control`

### 18.4 运行方式

- 每次修改核心 prompt 或模型路由后执行 `novel eval run`
- 输出分数、评语、相对上一个基线的变化
- 报告写入 `reports/evals/`

### 18.5 设计边界

- Eval 只做回归参考，不直接替代人工文学判断
- Judge 不进入正式写作链路
- 评测集必须固定，以便横向比较

---

## 19. MVP 范围

### 19.1 必做

1. 项目初始化
2. 用户级 / 项目级模型引擎配置
3. 单章编辑流
4. 单章生成流
5. 一致性检查流
6. 富文本友好的正文 diff 审查体验
7. 手动修改后的章节反向同步
8. diff / apply / rollback
9. 最小上下文预算控制
10. POV 污染检查

### 19.2 暂缓

1. 自动整书全规划
2. 多人实时协作
3. 在线同步
4. 重型外部向量数据库
5. 全自动发布平台适配
6. 高复杂度训练闭环

---

## 20. 实施顺序建议

### Phase 1

- Core workspace
- SQLite schema
- engine config loader
- CLI `init` / `inspect` / `engines test`
- 章节状态机与锁
- patch 数据模型
- 最小上下文预算器

### Phase 2

- `Director` / `Architect` / `Writer` / `Continuity` 最小闭环
- `plan` / `write` / `edit` / `check` 命令
- run artifacts 与 revision
- `Librarian` 反向同步
- Voice、POV、情绪 / 节奏约束

### Phase 3

- Desktop Client
- patch review / accept / reject
- task log / context panel
- Markdown AST diff 渲染
- 预算可视化

### Phase 4

- rollback
- revision history
- 模型路由策略
- 成本控制与缓存
- 轻量语义索引优化
- 本地 Eval Pipeline

---

## 21. 一句话总纲

**把小说当成一个可操作、可审查、可回滚的工程项目：正文是文件，设定是文件 + SQLite + 语义记忆，Agent 通过受控 Harness 在上下文预算内推进写作，并显式维护情绪曲线、角色声音、潜台词、感官锚点、POV 限制和章节状态，最终通过混合式 Patch / AST Diff 机制把 AI 创作变成真正可用的生产系统。**

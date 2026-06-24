# 分析报告反馈机制 — 产品方案

> 版本：v1.2  
> 日期：2026-06-22  
> 状态：产品方案 + 单条建议反馈技术实现 + Prompt 优化规范  
> 前置依赖：Phase 2（简历解析）、Phase 3（岗位匹配分析）已完成

---

## 1. 背景与目标

### 1.1 当前产品形态

系统已具备以下分析输出能力：

- **简历解析**：结构化提取基本信息、工作/教育经历、技能标签等
- **岗位匹配分析**：五维度评分（关键词覆盖、技能匹配、经验匹配、量化表达、表达质量）
- **优化建议**：`improvements`（待提升项）、`resumeSuggestions`（简历修改建议）
- **报告导出**：支持将岗位匹配分析导出为 PDF

### 1.2 核心问题

AI 分析常见痛点：

| 求职者心理 | 系统表现 | 后果 |
|-----------|---------|------|
| 「这分数不准」 | 只有分数，没有依据 | 不信任、弃用 |
| 「这建议太泛」 | 建议像模板 | 觉得没用 |
| 「我已经写了」 | AI 没读到 PDF 某段 | 觉得被冤枉 |
| 「这建议我不认同」 | 单向输出，无法反驳 | 产生抵触 |
| 「不知道改哪」 | 建议多但无优先级 | 焦虑、放弃 |

### 1.3 方案目标

反馈机制的核心价值不是「收集意见」，而是三件事：

1. **建立信任**：让用户感到「系统在听我说」
2. **校准认知**：区分「AI 错了」vs「我理解有偏差」
3. **喂养 AI**：把真实用户判断变成可学习的信号

---

## 2. 反馈覆盖层级

建议分 **三层粒度**，从轻到重：

```
整份分析报告
├── 报告级反馈（总体有用性、整体感受）
├── 模块级反馈（综合匹配度、五维度、重点关注、优势、待提升项）
└── 单条建议级反馈（improvements / resumeSuggestions / 维度分析文案）
```

### 2.1 报告级反馈（必做，门槛最低）

**位置**：岗位匹配卡片底部 / PDF 导出按钮旁

**内容**：

- 「这份分析对你有帮助吗？」👍 / 👎
- 可选 1 句话：「哪里最有用 / 最没用」
- 可选标签：太笼统 / 分数偏高 / 分数偏低 / 语气太冲 / 很有帮助

**作用**：快速衡量整体满意度，不增加操作负担。

### 2.2 模块级反馈（推荐做）

对以下模块分别收反馈：

| 模块 | 反馈问题 |
|------|---------|
| 综合匹配度 & 总结 | 「这个分数符合你的预期吗？」 |
| 五维度评分 | 「哪个维度最不准？」（多选） |
| 重点关注 | 「这些是你真正关心的问题吗？」 |
| 简历优势 | 「这些优势你认可吗？」 |
| 待提升项 | 「优先级排序合理吗？」 |

**形式**：轻量 👍👎 + 可选「偏高/偏低/不准」

### 2.3 单条建议级反馈（高价值，可二期）

针对每条 `improvement` / `resumeSuggestions`：

| 反馈类型 | 含义 | 对 AI 的价值 |
|---------|------|-------------|
| 有帮助 | 用户认可 | 正向样本 |
| 不适用 | 与岗位/经历无关 | 学习过滤泛化建议 |
| 不准确 | AI 误判简历内容 | 修正解析/匹配逻辑 |
| 我已经做了 | 简历里有但 AI 没识别 | 改进 PDF 解析 |
| 不想改 | 用户主观不接受 | 调整建议语气/优先级 |
| 补充说明 | 自由文本 | 高质量训练语料 |

**这是后续喂给 AI 最有价值的层级。**

---

## 3. 提升求职者接受度的设计

反馈机制和「接受度设计」要一起做，否则只收集差评，体验会更差。

### 3.1 先建立「可解释性」，再要反馈

每条建议尽量带上：

- **依据**：引用简历原文片段 or JD 关键词
- **影响**：「补上后预计提升关键词覆盖」
- **动作**：具体改哪一段、改成什么样（示例句）

**示例对比**：

> ❌ 「建议补充量化成果」  
> ✅ 「你在 XX 公司写了『负责项目推进』，JD 要求『数据驱动』。可改为：『主导 3 个迭代，DAU 提升 18%』」

用户看到依据，才更愿意点「有帮助」或「不准确」。

### 3.2 用「成长视角」替代「审判视角」

| 避免 | 改为 |
|------|------|
| 缺失、不足、低分 | 可提升空间、待加强 |
| 你不行 | 这个岗位更看重… |
| 0-100 绝对分数 | 匹配度 + 相对定位（如「高于 60% 同类简历」——后期可做） |

报告开头加一句 **免责声明式引导**：

> 「以下分析基于简历文本与岗位描述，是辅助参考，不代表招聘方真实评判标准。」

降低防御心理。

### 3.3 给用户「反驳权」

在分数/建议旁加：

- 「我觉得不准」→ 展开轻量表单（选原因 + 可选补充）
- 提交后展示：「已记录你的反馈，后续分析会参考你的意见」

**被倾听本身就能提升接受度**，即使 AI 还没立刻变好。

### 3.4 分层展示，避免信息压垮

当前报告内容已经很多，建议交互上：

1. **默认只看**：总结 + 重点关注 + Top 3 建议
2. **展开查看**：五维度详情、全部建议
3. **行动模式**：「按优先级逐条处理」勾选已完成

反馈跟着「行动模式」走——用户改完一条就点「已采纳 / 不适用」，比事后一次性评价更自然。

### 3.5 正向激励先行

在「简历优势」模块：

- 先展示 2-3 条优势
- 再进入待提升项

心理学上，**先肯定再建议** 比直接列问题更容易接受。

---

## 4. 反馈如何喂给 AI 优化分析

可以分三个阶段，不必一步到位 fine-tune。

### 4.1 阶段 A：Prompt 级优化（短期，成本低）

把聚合后的反馈统计写进 system prompt 或 few-shot 示例：

```
用户常见不认可点：
- 量化建议太泛（占比 32%）
- 技能「已具备」却被判缺失（占比 18%）

优化要求：
- 每条建议必须引用简历原文
- 标注技能前二次核对 skills 字段
```

**触发条件**：某类负面反馈 > 阈值时，人工更新 prompt。具体映射规则与迭代流程见 [§13 Prompt 优化规范](#13-prompt-优化规范)。

### 4.2 阶段 B：会话级个性化（中期）

用户点「不准确」并补充说明后，**同一份报告内**可触发：

> 「根据你的补充，重新分析这一条建议」

**实现方式**：

- 把用户反馈 + 原简历 + JD + 原建议 → 二次 AI 调用
- 只重生成被质疑的那条，不全量重跑

**好处**：即时可见改进，用户感知强；也为后续训练攒高质量 pair 数据。

### 4.3 阶段 C：数据闭环 & 模型优化（长期）

沉淀数据结构示意：

```
analysis_feedbacks
├── id, user_id, task_id, match_id
├── feedback_level: report | module | suggestion
├── target_key: e.g. "improvements[2]" / "dimensionScores.skillMatch"
├── feedback_type: helpful | inaccurate | not_applicable | already_done | ...
├── comment: 用户自由文本
├── original_content: AI 原始输出快照
└── created_at
```

**后续用途**：

| 数据用途 | 方式 |
|---------|------|
| 评估 AI 质量 | 按维度/岗位类型统计 👍率 |
| Prompt 迭代 | 抽取「不准确」case 做 bad case 库 |
| RAG 增强 | 相似岗位的历史高赞建议作为参考 |
| Fine-tune | 积累 (简历+JD+反馈修正) 三元组 |

**注意**：上线初期样本少，不要过早 fine-tune；先做统计 + prompt 调整更务实。

---

## 5. 推荐产品流程

```
求职者查看岗位匹配报告
    ↓
展示总结 + 依据 + Top 建议
    ↓
对单条建议点「不准确」
    ↓
弹出原因选择 + 补充说明
    ↓
提交反馈 → 存储反馈快照
    ↓
提示「已记录，是否重新分析此项？」
    ↓
（可选）带反馈上下文局部重生成 → 更新该条建议
    ↓
周期性聚合反馈 → 优化 Prompt
```

---

## 6. 数据表设计建议（概念层）

> **已实现**：单条建议反馈见 `suggestion_feedbacks` 表，详见 [§12.3 数据库](#123-数据库)。以下为完整方案的目标结构。

### 6.1 `analysis_feedbacks` — 原始反馈

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| user_id | BIGINT | 用户 ID |
| task_id | BIGINT | 分析任务 ID |
| match_id | BIGINT | 岗位匹配 ID（可空，报告级反馈时为空） |
| feedback_level | ENUM | `report` / `module` / `suggestion` |
| target_key | VARCHAR | 定位 JSON 内路径，如 `improvements[2]` |
| feedback_type | ENUM | `helpful` / `inaccurate` / `not_applicable` / `already_done` / `disagree` 等 |
| rating | TINYINT | 1-5 星（可选） |
| comment | TEXT | 用户自由文本 |
| original_content | JSON | AI 原始输出快照 |
| created_at | DATETIME | 创建时间 |

### 6.2 `feedback_summaries` — 聚合统计（定时任务生成）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| dimension | VARCHAR | 维度或模块名 |
| job_category | VARCHAR | 岗位类型（可选分类） |
| helpful_rate | DECIMAL | 有帮助占比 |
| top_issues | JSON | Top 负面反馈类型统计 |
| period_start | DATE | 统计周期起 |
| period_end | DATE | 统计周期止 |

### 6.3 `suggestion_revisions`（可选）— 局部重分析记录

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| feedback_id | BIGINT | 关联反馈 |
| original_suggestion | TEXT | 原建议 |
| revised_suggestion | TEXT | 重生成建议 |
| ai_model | VARCHAR | 使用的模型 |
| created_at | DATETIME | 创建时间 |

### 6.4 设计原则

- **存 AI 输出快照**：避免用户改简历后无法对齐
- **存 target_key**：精确定位到 `match_data` JSON 内某条建议
- **匿名化聚合**：用于 prompt 优化时不暴露个人信息

---

## 7. API 接口设计（概念层）

> **已实现**：单条建议反馈 3 个接口见 [§12.4 API 接口（已实现）](#124-api-接口已实现)。下表为完整方案的目标接口。

| 方法 | 路径 | 说明 | 状态 |
|------|------|------|------|
| POST | `/api/v1/analysis/:taskId/feedbacks` | 提交报告级/模块级反馈 | 未实现 |
| POST | `/api/v1/analysis/:taskId/jd-matches/:matchId/feedbacks` | 提交单条建议反馈 | ✅ 已实现 |
| POST | `/api/v1/analysis/:taskId/jd-matches/:matchId/suggestions/regenerate` | 基于反馈局部重分析 | ✅ 已实现 |
| GET | `/api/v1/analysis/:taskId/jd-matches/:matchId/feedbacks` | 获取当前用户已提交的反馈 | ✅ 已实现 |

---

## 8. 分阶段落地建议

| 阶段 | 范围 | 目标 | 状态 |
|------|------|------|------|
| **P1** | 报告级 👍👎 + 2-3 个标签 | 验证用户意愿，零学习成本 | 未开始 |
| **P2** | 单条建议反馈 + 依据展示增强 | 提升接受度，开始攒数据 | ✅ 建议反馈已落地（简化为接受/不接受） |
| **P3** | 「不准 → 局部重分析」 | 形成即时闭环，提高留存 | ✅ 重生成已落地 |
| **P4** | 反馈驱动 Prompt 自动迭代 | 分析质量持续提升 | 未开始 |
| **P5** | 跨用户 RAG / Fine-tune | 规模化智能优化 | 未开始 |

---

## 9. 风险与边界

| 风险 | 应对 |
|------|------|
| 反馈不代表真理 | 用户也可能高估自己，需与简历原文交叉验证 |
| 强迫反馈 | 不要阻断导出 PDF / 离开页面前弹窗 |
| 负面反馈无回应 | 点「不准」后必须有回应（重分析 or 解释） |
| 隐私 | 自由文本可能含敏感信息，需明确仅用于改进分析 |
| 冷启动 | 前期样本少，UI 显示「你的反馈将帮助改进分析」而非夸大「已学习」 |

---

## 10. 总结

| 问题 | 建议 |
|------|------|
| 要不要做反馈？ | **要**，这是信任 + AI 迭代的基础设施 |
| 先做哪一层？ | 报告级 → 单条建议级 → 局部重分析 |
| 怎么提高接受度？ | 可解释 + 成长视角 + 反驳权 + 先扬后抑 + 分层展示 |
| 怎么喂给 AI？ | 短期改 Prompt → 中期局部重生成 → 长期数据闭环 |
| 最大杠杆点？ | **单条建议 + 依据引用 + 不准可重分析** |

---

## 11. 后续可深入的方向

1. **P1 报告级 / 模块级反馈**：整份报告 👍👎、五维度模块反馈（当前未实现）
2. **反馈类型扩展**：从 `accepted/rejected` 扩展为 `helpful / inaccurate / not_applicable / already_done` 等细粒度枚举
3. **聚合统计 & Prompt 自动迭代**：`feedback_summaries` 定时任务、负面 case 库（规范见 [§13 Prompt 优化规范](#13-prompt-优化规范)）
4. **重生成历史留存**：`suggestion_revisions` 表记录原建议 vs 新建议，用于训练数据沉淀

---

## 12. 技术实现（当前代码）

本节记录 **已落地的单条建议级反馈 + 局部重生成** 实现，与上文产品方案对照阅读。

### 12.1 实现范围对照

| 方案层级 | 产品方案 | 当前实现 | 说明 |
|---------|---------|---------|------|
| 报告级反馈 | 👍👎 + 标签 | ❌ 未实现 | — |
| 模块级反馈 | 五维度 / 优势 / 总结 | ❌ 未实现 | — |
| 单条建议反馈 | 6 种细粒度类型 | ✅ 部分实现 | 简化为 `accepted` / `rejected` 二选一 |
| 局部重分析 | 带反馈上下文重生成 | ✅ 已实现 | 仅针对 `improvements` / `resumeSuggestions` |
| 反馈聚合 | `feedback_summaries` | ❌ 未实现 | — |
| 重生成历史 | `suggestion_revisions` | ❌ 未实现 | 重生成后删除反馈记录，不落库历史 |

**当前落地阶段**：对应产品路线 **P2（单条建议反馈）+ P3（不准 → 局部重分析）** 的 MVP 版本。

### 12.2 整体架构

```
前端 JobMatchResultCard
  └── SuggestionFeedbackBar（每条建议旁）
        ├── POST .../feedbacks          → 提交接受/不接受
        └── POST .../suggestions/regenerate → 带补充说明重生成

后端 analysis 路由
  └── suggestionFeedbackController
        └── suggestionFeedbackService
              ├── SuggestionFeedback（Sequelize Model）
              ├── JobMatch.match_data（读写建议内容）
              └── jdMatchService.regenerateSuggestion（AI 二次调用）
```

**数据流**：

1. 用户查看岗位匹配报告 → `GET /analysis/:taskId/jd-matches` 批量附带 `feedbacks` 映射
2. 用户点「接受 / 不接受」→ `upsert` 写入 `suggestion_feedbacks`
3. 用户点「不接受」后可填补充说明 → 调用 AI 重生成 → 更新 `job_matches.match_data` 对应条目 → **删除该条反馈记录**

### 12.3 数据库

迁移文件：`database/schemas/004_suggestion_feedbacks.sql`

实际表名 **`suggestion_feedbacks`**（非方案中的 `analysis_feedbacks`），字段更精简：

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT UNSIGNED | 主键 |
| match_id | BIGINT UNSIGNED | 关联 `job_matches.id`，级联删除 |
| user_id | BIGINT UNSIGNED | 关联 `users.id`，级联删除 |
| suggestion_type | ENUM | `improvement` / `resume_suggestion` |
| target_index | INT UNSIGNED | 在 `improvements[]` 或 `resumeSuggestions[]` 中的下标 |
| acceptance | ENUM | `accepted` / `rejected` |
| created_at / updated_at | DATETIME | 创建 / 更新时间 |

**唯一约束**：`(match_id, user_id, suggestion_type, target_index)` — 同一用户对同一条建议只能保留一条反馈，重复提交走 upsert 覆盖。

**与 `target_key` 的映射**（`suggestionFeedbackService.buildTargetKey`）：

```
improvement      + index 2  →  improvements[2]
resume_suggestion + index 1  →  resumeSuggestions[1]
```

**未落库的字段**（相对产品方案）：`task_id`、`feedback_level`、`comment`、`original_content`、`rating`。

### 12.4 API 接口（已实现）

路由前缀：`/api/v1/analysis`（`backend/src/routes/analysis.js`），均需登录（`authMiddleware`）。

#### GET `/:taskId/jd-matches/:matchId/feedbacks`

获取当前用户对该岗位匹配的所有建议反馈。

**响应示例**：

```json
{
  "code": 0,
  "data": {
    "improvements[0]": "accepted",
    "resumeSuggestions[1]": "rejected"
  }
}
```

> 列表接口 `GET /:taskId/jd-matches` 也会通过 `listFeedbacksByMatchIds` 批量附带 `feedbacks` 字段，前端无需单独请求。

#### POST `/:taskId/jd-matches/:matchId/feedbacks`

提交或更新单条建议反馈。

**请求体**：

```json
{
  "suggestionType": "improvement",
  "targetIndex": 0,
  "acceptance": "rejected"
}
```

| 字段 | 约束 |
|------|------|
| suggestionType | `improvement` \| `resume_suggestion` |
| targetIndex | 非负整数，且须在 `match_data` 对应数组范围内 |
| acceptance | `accepted` \| `rejected` |

**响应**：`{ targetKey, acceptance }`

#### POST `/:taskId/jd-matches/:matchId/suggestions/regenerate`

基于已提交的反馈 + 可选补充说明，局部重生成一条建议。

**请求体**：

```json
{
  "suggestionType": "improvement",
  "targetIndex": 0,
  "userComment": "我简历里已经写了相关量化数据"
}
```

| 字段 | 约束 |
|------|------|
| userComment | 可选，最长 500 字 |

**前置条件**：该 `(match_id, user_id, suggestion_type, target_index)` 必须已有反馈记录，否则返回 `400`「请先对这条建议提交反馈后再重新生成」。

**响应**：

```json
{
  "targetKey": "improvements[0]",
  "suggestionType": "improvement",
  "targetIndex": 0,
  "content": { "category": "...", "priority": "high", "issue": "...", "suggestion": "..." },
  "matchData": { /* 更新后的完整 match_data */ }
}
```

**副作用**：

- `job_matches.match_data` 中对应条目被 AI 新内容替换
- 该条 `suggestion_feedbacks` 记录被 **删除**（用户可对新建议再次反馈）

### 12.5 后端模块

| 文件 | 职责 |
|------|------|
| `backend/src/models/SuggestionFeedback.js` | Sequelize 模型定义 |
| `backend/src/models/index.js` | `User` / `JobMatch` 与 `SuggestionFeedback` 关联 |
| `backend/src/services/suggestionFeedbackService.js` | 核心业务：校验归属、upsert、重生成编排 |
| `backend/src/services/jdMatchService.js` | `regenerateSuggestion()` — AI Prompt 与 JSON 解析 |
| `backend/src/services/jobMatchService.js` | 列表查询时批量挂载 `feedbacks` |
| `backend/src/controllers/suggestionFeedbackController.js` | HTTP 入参 / 错误码映射 |
| `backend/src/routes/analysis.js` | 路由注册 + `express-validator` 校验 |

**权限与校验**：

- `getOwnedMatch(matchId, taskId, userId)`：校验 `job_matches` 记录属于当前用户且 `task_id` 匹配
- `validateSuggestionTarget()`：校验 `targetIndex` 在 `match_data.improvements` / `resumeSuggestions` 数组范围内
- 重生成额外要求 `AnalysisTask` 已完成且 `parsed_data` 存在

**错误码**：

| code | HTTP | 场景 |
|------|------|------|
| 40401 | 404 | 岗位匹配 / 任务不存在 |
| 40001 | 400 | 参数无效、索引越界、未先提交反馈 |
| 50001 | 500 | AI 返回空 / JSON 非法 |
| 50003 | 500 | DeepSeek 余额不足 |

### 12.6 AI 局部重生成

实现位置：`jdMatchService.regenerateSuggestion()`

**输入上下文**：

- 岗位名称 + JD 全文
- 简历结构化数据 `parsed_data`
- 简历原始文本前 4000 字
- 原建议内容 `originalContent`
- 用户反馈类型（接受 →「希望进一步优化细节」；不接受 →「认为不准确或不适用」）
- 用户补充说明 `userComment`（可选）

**System Prompt 要点**：

1. 严格输出 JSON
2. 新建议须引用简历原文或 JD 关键词
3. 不接受时避免重复原表述，换角度或补充依据
4. 语气专业、鼓励，避免审判式

**输出格式**：

- `improvement`：`{ category, priority, issue, suggestion }`
- `resume_suggestion`：`{ suggestion: "..." }` → 取字符串写入 `match_data.resumeSuggestions[index]`

**模型参数**：`temperature: 0.4`，`max_tokens: 1024`，`response_format: json_object`

### 12.7 前端实现

| 文件 | 职责 |
|------|------|
| `frontend/src/components/resume/SuggestionFeedbackBar.tsx` | 反馈 UI：接受 / 不接受按钮、补充说明输入、重生成按钮 |
| `frontend/src/components/resume/JobMatchResultCard.tsx` | 在「待提升项」「简历修改建议」每条下方挂载 `SuggestionFeedbackBar` |
| `frontend/src/api/resume.ts` | `listSuggestionFeedbacks` / `submitSuggestionFeedback` / `regenerateSuggestion` |
| `frontend/src/types/resume.ts` | `SuggestionAcceptance`、`SuggestionFeedbackMap` 等类型 |
| `frontend/src/assets/styles/job-match.css` | `.job-match-feedback*` 样式（新拟态按钮、激活态、重生成区） |

**交互逻辑**（`SuggestionFeedbackBar`）：

1. 点击「接受 / 不接受」→ 立即 `POST .../feedbacks` → 本地 `onChange` 更新高亮
2. 仅当 `value === 'rejected'` 时展示补充说明输入框 +「根据反馈重新生成」按钮
3. 重生成成功 → `onRegenerated(targetKey, matchData)` → 父组件更新 `matchData` 并 **清除该条 feedback 状态**

**挂载位置**：

- `improvements[i]` → `targetKey: improvements[${originalIndex}]`（排序展示但索引保持原始下标）
- `resumeSuggestions[i]` → `targetKey: resumeSuggestions[${index}]`

### 12.8 关键业务规则

| 规则 | 说明 |
|------|------|
| 一用户一条建议一反馈 | 唯一键 upsert，后提交覆盖先提交 |
| 重生成必须先有反馈 | 防止无上下文调用 AI |
| 重生成后删除反馈 | 新建议视为「未评价」状态，鼓励用户二次确认 |
| 删除岗位匹配级联删反馈 | `ON DELETE CASCADE` |
| 不接受才展示重生成 | 接受仅记录正向信号，不触发 AI |
| `userComment` 不落库 | 仅作为重生成 Prompt 输入，不写入 `suggestion_feedbacks` |

### 12.9 与产品方案的差异 & 演进建议

| 产品方案 | 当前实现 | 演进方向 |
|---------|---------|---------|
| `analysis_feedbacks` 多层级表 | 单表 `suggestion_feedbacks` | 可扩展 `feedback_level` 字段或拆表 |
| 6 种 `feedback_type` | `accepted` / `rejected` | 不接受时可弹原因多选（映射到 `not_applicable` 等） |
| 存 `original_content` 快照 | 未存 | 重生成前写入 JSON 快照，配合 `suggestion_revisions` |
| 存 `comment` 自由文本 | 仅重生成时透传 | 反馈提交时可选保存 comment |
| `feedback_summaries` 聚合 | 未做 | 定时任务统计 👍率，驱动 Prompt 迭代（阶段 A） |
| API 路径 `.../suggestions/:key/revise` | `.../suggestions/regenerate` | 路径已固定，文档以代码为准 |

---

## 13. Prompt 优化规范

本节定义 **用户反馈 → AI Prompt 调整** 的映射规则与迭代流程，覆盖两类 Prompt：

| Prompt | 代码位置 | 触发场景 | 当前参数 |
|--------|---------|---------|---------|
| 全量岗位匹配 `SYSTEM_PROMPT` | `jdMatchService.js` → `analyzeJobMatch()` | 新建岗位匹配分析 | `temperature: 0.3`，`max_tokens: 4096` |
| 局部重生成 `REGENERATE_SYSTEM_PROMPT` | `jdMatchService.js` → `regenerateSuggestion()` | 用户对单条建议提交反馈后重生成 | `temperature: 0.4`，`max_tokens: 1024` |

优化分 **即时层**（单次重生成 Prompt 注入）和 **全局层**（周期性修订 `SYSTEM_PROMPT`），两层互补、不互相替代。

### 13.1 设计原则

1. **依据优先**：任何建议必须能追溯到简历原文片段或 JD 关键词，禁止无出处断言
2. **反馈驱动，不迎合**：用户说不接受时，先核对 `parsed_data` / `rawText`，再决定撤回还是换表述
3. **最小改动**：全局 Prompt 每次只加 1-2 条约束，避免 Prompt 膨胀导致遗忘
4. **可度量**：每条 Prompt 变更须对应可统计的反馈指标（如某类 `rejected` 占比下降）
5. **语气一致**：成长视角、鼓励式表达，与 §3.2 产品文案对齐

### 13.2 反馈类型 → 重写策略映射

#### 13.2.1 当前实现（`accepted` / `rejected`）

| acceptance | Prompt 注入标签（`feedbackLabel`） | AI 重写策略 | 输出约束 |
|------------|-----------------------------------|------------|---------|
| `accepted` | 「用户已接受，希望进一步优化细节」 | 保留原建议方向，补充更具体的改法、示例句、预期影响 | `issue` 可微调；`suggestion` 必须更细 |
| `rejected` | 「用户不接受，认为建议不准确或不适用」 | 换角度或撤回误判；**禁止**重复原 `suggestion` 表述 | 必须引用简历/JD 新依据；`priority` 可下调 |

`userComment`（可选，≤500 字）原样拼入 user prompt 的「用户补充说明」段，不做预处理；AI 自行理解意图。

#### 13.2.2 目标扩展（细粒度 `feedback_type`）

产品方案中的 6 类反馈落地后，重生成 Prompt 应按类型注入 **差异化指令**：

| feedback_type | 用户含义 | 重生成策略 | System Prompt 追加指令 |
|--------------|---------|-----------|------------------------|
| `helpful` | 认可建议 | 细化执行步骤，给 1 条示例改写句 | 「在认可方向上补充可复制的修改示例」 |
| `inaccurate` | AI 误判事实 | 撤回或修正 `issue`；重新核对 `skills` / `workExperience` / `rawText` | 「若简历中已有相关内容，必须承认误判并改为肯定或换一条真实缺口」 |
| `not_applicable` | 与岗位/经历无关 | 替换为与 JD 更相关的建议；降低 `priority` | 「不得再围绕原 category 给类似建议；从 JD 核心要求中另选一条」 |
| `already_done` | 简历有但 AI 没识别 | 在 `rawText` 中定位已有表述，改建议为「突出/前移/量化」 | 「先在原始文本中检索用户声称已有的内容；若找到，建议如何改写呈现而非要求新增」 |
| `disagree` | 主观不认同 | 软化语气，说明「岗位偏好」而非「能力不足」 | 「用『该岗位更看重…』替代『你缺乏…』；提供可选方案而非唯一标准」 |
| `too_vague` | 建议太泛 | 强制引用具体经历段落 + JD 关键词 + 改写示例 | 「suggestion 须包含：引用句 + 改写示例 + 预期提升点」 |

**实现建议**：`rejected` 提交时弹窗多选原因 → 映射为 `feedback_type` → `regenerateSuggestion()` 根据类型选择 `REGENERATE_STRATEGY[type]` 模板片段拼入 user prompt。

#### 13.2.3 用户补充说明（`userComment`）意图识别

在未做 NLP 分类前，可用 **关键词启发式** 辅助注入（`suggestionFeedbackService` 或 Prompt 层）：

| 用户表述特征 | 推断意图 | 追加 Prompt 片段 |
|-------------|---------|-----------------|
| 「已经写了」「简历里有」「做过」 | `already_done` | 「请先在原始文本中搜索用户声称已有的内容，再决定建议」 |
| 「不相关」「和这个岗位没关系」 | `not_applicable` | 「请从 JD 核心职责重新选取一条更相关的改进点」 |
| 「太笼统」「不够具体」 | `too_vague` | 「必须给出含公司名/项目名/数字的改写示例句」 |
| 「分数太高/太低」 | 分数校准（模块级） | 局部重生成不适用；记入模块反馈，用于全局 Prompt |
| 「我有 X 年经验」 | `inaccurate`（经验维度） | 「重新核对 workExperience 与 JD 年限要求，修正 issue 描述」 |

多条特征命中时取 **优先级最高** 的策略：`already_done` > `inaccurate` > `not_applicable` > `too_vague` > `disagree`。

### 13.3 全量分析 Prompt 优化（`SYSTEM_PROMPT`）

对应 §4.1 阶段 A，由 `feedback_summaries` 或人工复盘驱动，修订 `jdMatchService.js` 中的 `SYSTEM_PROMPT`。

#### 13.3.1 负面反馈 → 全局约束对照表

| 高频负面反馈（聚合维度） | 根因 | 建议追加到 `SYSTEM_PROMPT` 的约束 |
|------------------------|------|----------------------------------|
| 量化建议太泛 | 未引用具体经历 | 「improvements 每条 suggestion 须引用简历中具体公司/项目/职责原文」 |
| 技能已具备却判缺失 | 只扫 JD 未交叉 `skills` | 「missingSkills 须与 parsed_data.skills 及工作经历描述交叉验证后再列出」 |
| 关键词误报缺失 | 同义词/英文缩写未识别 | 「匹配关键词时考虑同义词、缩写（如 K8s/Kubernetes）」 |
| 分数与文案不一致 | 评分缺乏锚点 | 「各维度 score 须与 analysis 文字一致；60 分表示有明显缺口，80 分表示基本满足」 |
| 建议与岗位无关 | JD 噪声段落干扰 | 「优先对齐 JD 中『任职要求』『岗位职责』段落，忽略福利/文化类描述」 |
| 语气审判感强 | 缺正向框架 | 「issue 用『可提升空间』表述；先列 strengths 再列 improvements」 |
| 重复建议 | improvements 与 resumeSuggestions 内容重叠 | 「improvements 侧重问题诊断，resumeSuggestions 侧重可直接粘贴的修改文案，二者不得重复」 |

#### 13.3.2 正向反馈 → Few-shot 沉淀

当某条建议被 `accepted` 且用户未触发重生成，或重生成后再次被 `accepted`，可进入 **高赞样本库**：

```
# few-shot 示例（按岗位类型分组，注入 user prompt 末尾）
## 参考：同类岗位高赞建议写法
- 原简历片段：「负责后台系统开发」
- JD 要求：「高并发、性能优化」
- 高赞建议：「将『负责后台开发』改为『主导订单服务重构，QPS 从 2k 提升至 1.2w』」
```

注入规则：

- 每个岗位大类（后端/产品/运营…）最多保留 **3 条** few-shot，避免 token 膨胀
- 样本须脱敏（公司名泛化）
- 仅当 `helpful_rate` 高于阈值（建议 ≥ 70%）且样本量 ≥ 20 时启用

#### 13.3.3 `improvements` 输出结构约束（建议固化进 Prompt）

当前 JSON 模板已有 `category / priority / issue / suggestion`，建议追加字段规范（可先写进 Prompt，后续再改 schema）：

| 字段 | 约束 |
|------|------|
| `category` | 五维度之一或「简历呈现」「岗位对齐」 |
| `priority` | `high` 仅限影响投递决策的硬伤；同报告 `high` ≤ 2 条 |
| `issue` | 1 句话，含简历引用或 JD 引用 |
| `suggestion` | 含「改什么 → 改成什么」；优先给示例句 |

### 13.4 局部重生成 Prompt 优化（`REGENERATE_SYSTEM_PROMPT`）

当前实现见 `jdMatchService.regenerateSuggestion()`，user prompt 结构固定为：

```
目标岗位 → 简历结构化数据 → 原始文本摘要(4k) → 原建议 → 用户反馈 → 输出 JSON 模板
```

#### 13.4.1 按 `suggestionType` 的差异化要求

| suggestionType | 输出结构 | 重生成重点 |
|---------------|---------|-----------|
| `improvement` | `{ category, priority, issue, suggestion }` | 允许更新 `issue`；`suggestion` 必须可执行 |
| `resume_suggestion` | 字符串 | 输出完整可直接用于简历的一句话或短段 |

#### 13.4.2 重生成质量门禁（代码层 `normalize` 前校验）

建议在 `regenerateSuggestion()` 返回前增加软校验（未通过可自动重试 1 次）：

| 检查项 | 规则 |
|--------|------|
| 非空 | `suggestion` 字段非空且 ≥ 20 字 |
| 不重复 | 新 `suggestion` 与原内容 Jaccard 相似度 < 0.6（`rejected` 时） |
| 有依据 | 新文本含简历中的至少 1 个实体（公司名/技能/项目名）或 JD 关键词 |
| 语气 | 不含「不合格」「严重不足」等审判词（可维护黑名单） |

#### 13.4.3 `accepted` 重生成 vs `rejected` 重生成

| 维度 | accepted | rejected |
|------|----------|----------|
| temperature | 0.3（更稳） | 0.5（更发散，换角度） |
| 是否允许改 `priority` | 否，保持或仅升 | 是，可降为 `medium` / `low` |
| 是否允许改 `category` | 否 | 是（`not_applicable` 时必须改） |
| 重试策略 | 细化不够则降 temperature 重试 | 相似度过高则提高 temperature 重试 |

> 当前代码统一 `temperature: 0.4`，上表为 **推荐演进参数**，落地时按 A/B 验证调整。

### 13.5 迭代流程与触发条件

```
                    ┌─────────────────────────────────┐
                    │  用户反馈持续写入 suggestion_feedbacks │
                    └───────────────┬─────────────────┘
                                    ▼
                    ┌─────────────────────────────────┐
                    │  周度聚合（feedback_summaries）      │
                    │  - 按 category / 岗位类型统计 rejected 率 │
                    │  - 抽取 userComment 高频词           │
                    └───────────────┬─────────────────┘
                                    ▼
              ┌─────────────────────┴─────────────────────┐
              ▼                                           ▼
   rejected 率 > 40% 且样本 ≥ 30              accepted 率 > 75% 且样本 ≥ 20
   → 修订 SYSTEM_PROMPT（§13.3）               → 沉淀 few-shot（§13.3.2）
              │                                           │
              └─────────────────────┬─────────────────────┘
                                    ▼
                    ┌─────────────────────────────────┐
                    │  人工 Review + 影子环境试跑 20 份简历   │
                    │  对比：分数分布、建议长度、rejected 率    │
                    └───────────────┬─────────────────┘
                                    ▼
                    ┌─────────────────────────────────┐
                    │  上线 Prompt 变更，记录版本号与变更说明    │
                    └─────────────────────────────────┘
```

**触发阈值（初始建议，可按数据调整）**：

| 指标 | 阈值 | 动作 |
|------|------|------|
| 某 `category` 的 `rejected` 占比 | > 40% 且 n ≥ 30 | 修订 `SYSTEM_PROMPT` 对应约束 |
| 重生成后再次被 `rejected` | > 25% 且 n ≥ 15 | 修订 `REGENERATE_SYSTEM_PROMPT` |
| `userComment` 含「已经写了」 | > 15% 的 rejected | 加强 `rawText` 检索指令 + 考虑改进 PDF 解析 |
| 全局 `accepted` 率 | < 50% 且 n ≥ 50 | 启动 bad case 人工复盘 |

**冷启动期**（总反馈 < 100 条）：仅做人工抽检 + 局部修 Prompt，不做自动触发。

### 13.6 Prompt 版本管理

建议在 `jdMatchService.js` 或独立 `prompts/` 目录维护：

```
prompts/
├── jd-match-v1.0.js      # SYSTEM_PROMPT + MATCH_JSON_TEMPLATE
├── jd-match-v1.1.js      # 追加技能交叉验证约束
├── regenerate-v1.0.js    # REGENERATE_SYSTEM_PROMPT
└── CHANGELOG.md          # 每条变更关联的反馈统计快照
```

`job_matches.ai_model` 旁可增 `prompt_version` 字段（可选），便于回溯某次分析使用的 Prompt 版本。

变更记录模板：

```markdown
## v1.1 — 2026-07-01
- 变更：SYSTEM_PROMPT 增加 skills 交叉验证
- 动因：skillMatch rejected 率 42%（n=38），top comment「技能明明有」
- 验证：影子试跑 20 份，rejected 率 42% → 31%
```

### 13.7 Bad Case 库规范

从 `rejected` + `userComment` 中抽取案例，结构：

```json
{
  "id": "bc-20260622-001",
  "jobCategory": "后端开发",
  "targetKey": "improvements[1]",
  "feedbackType": "already_done",
  "originalSuggestion": "建议补充 Redis 使用经验",
  "userComment": "项目经历里写了缓存优化",
  "resumeEvidence": "…使用 Redis 做热点数据缓存，命中率 95%…",
  "expectedRewrite": "建议将 Redis 经验从项目描述前移并量化命中率",
  "promptFix": "SYSTEM_PROMPT §技能交叉验证"
}
```

用途：

1. 新版本 Prompt 上线前的 **回归测试集**（期望重生成后 `accepted`）
2. few-shot 候选（经脱敏）
3. 长期 fine-tune 三元组

### 13.8 质量检查清单（Prompt 变更 PR 必查）

- [ ] 变更是否对应明确的反馈统计或 bad case？
- [ ] 新增约束是否与现有约束矛盾？
- [ ] `improvements` / `resumeSuggestions` 最低条数要求是否仍满足？
- [ ] JSON 输出模板是否仍合法、字段未被破坏？
- [ ] 影子试跑 rejected 率是否下降或持平？
- [ ] token 增量是否可控（SYSTEM_PROMPT 建议 < 800 字）？
- [ ] 语气是否保持成长视角、无审判词？

### 13.9 与现有代码的对接点

| 改动类型 | 修改文件 | 说明 |
|---------|---------|------|
| 全局分析质量 | `backend/src/services/jdMatchService.js` → `SYSTEM_PROMPT` | 影响所有新岗位匹配 |
| 局部重生成 | 同文件 → `REGENERATE_SYSTEM_PROMPT` + `regenerateSuggestion()` | 影响反馈后重生成 |
| 反馈类型分支 | `suggestionFeedbackService.js` → `regenerateSuggestion()` | 根据 `feedback_type` 选择策略片段 |
| 聚合触发 | 新建 `feedbackSummaryService.js`（待实现） | 读 `suggestion_feedbacks` 写 `feedback_summaries` |
| 前端原因多选 | `SuggestionFeedbackBar.tsx` | `rejected` 时提交 `feedbackType` + `userComment` |

---

## 附录：与现有数据结构的关系

当前 `job_matches.match_data` JSON 结构：

```json
{
  "matchScore": 75,
  "summary": "整体匹配度评价",
  "dimensionScores": {
    "keywordCoverage": { "score": 72, "analysis": "...", "matchedKeywords": [], "missingKeywords": [] },
    "skillMatch": { "score": 80, "analysis": "...", "matchedSkills": [], "missingSkills": [] },
    "experienceMatch": { "score": 65, "analysis": "..." },
    "quantifiedExpression": { "score": 50, "analysis": "...", "suggestions": [] },
    "expressionQuality": { "score": 70, "analysis": "..." }
  },
  "strengths": ["简历优势1"],
  "improvements": [
    { "category": "关键词覆盖", "priority": "high", "issue": "...", "suggestion": "..." }
  ],
  "resumeSuggestions": ["针对该岗位的具体简历修改建议"]
}
```

反馈 `target_key` 建议与上述结构对齐，例如：

- `summary`
- `dimensionScores.skillMatch`
- `improvements[0]`
- `resumeSuggestions[2]`

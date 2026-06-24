# 大模型工具调用（Function Calling）技术方案

> 版本：v1.0  
> 日期：2026-06-24  
> 状态：已实现  
> 功能入口：侧边栏「LLM 学习」→ `/llm-learning`

---

## 1. 背景与目标

### 1.1 问题

大语言模型（LLM）本身无法直接访问数据库或外部 API。若用户问「我有多少份简历？」，模型只能凭训练数据猜测，无法给出真实数字。

### 1.2 解决方案

通过 **Function Calling（工具调用）** 机制：

1. 后端向模型注册一组「工具」（函数定义）
2. 模型根据用户问题，**自主决定**是否调用、调用哪个工具
3. 后端执行对应业务逻辑（查数据库 / 调 API），将结果以 `role: tool` 消息回传给模型
4. 模型基于真实数据生成最终回答

### 1.3 本模块演示场景

| 工具 | 功能 | 实际调用 |
|------|------|----------|
| `get_resume_count` | 获取简历数量统计 | `resumeService.getStats()` |
| `get_analysis_report_count` | 获取分析报告数量 | `analysisService.listAnalysisHistory()` |

用户提问示例：「告诉我简历总数和已完成的分析报告数量」  
→ 模型依次调用两个工具 → 后端执行 → 返回完整调用链路 + 最终回答。

---

## 2. 整体架构

```
┌─────────────┐     POST /llm-demo/chat      ┌──────────────────────────┐
│  前端页面    │ ──────────────────────────▶│  llmToolDemoController   │
│ LlmLearning │                              └────────────┬─────────────┘
└─────────────┘                                           │
                                                          ▼
                                              ┌──────────────────────────┐
                                              │  llmToolDemoService      │
                                              │  chatWithTools()         │
                                              └────────────┬─────────────┘
                                                           │
                    ┌──────────────────────────────────────┼──────────────────────────┐
                    │                                      │                          │
                    ▼                                      ▼                          ▼
           ┌───────────────┐                    ┌─────────────────┐         ┌──────────────────┐
           │ DeepSeek API  │                    │ resumeService   │         │ analysisService  │
           │ (OpenAI SDK)  │                    │ .getStats()     │         │ .listAnalysis... │
           └───────────────┘                    └─────────────────┘         └──────────────────┘
```

### 2.1 调用时序

```mermaid
sequenceDiagram
    participant U as 用户
    participant F as 前端
    participant B as 后端 Service
    participant L as 大模型 (DeepSeek)
    participant D as 数据库/API

    U->>F: 输入问题
    F->>B: POST /llm-demo/chat { message }
    B->>L: chat.completions (tools + messages)
    L-->>B: tool_calls: [get_resume_count]
    B->>D: resumeService.getStats(userId)
    D-->>B: { totalResumes, parsedResumes, ... }
    B->>L: role: tool, content: 结果 JSON
    L-->>B: tool_calls: [get_analysis_report_count]
    B->>D: analysisService.listAnalysisHistory(...)
    D-->>B: { total: N }
    B->>L: role: tool, content: 结果 JSON
    L-->>B: content: 最终中文回答
    B-->>F: { answer, steps, toolCallsCount }
    F-->>U: Timeline 展示调用链路 + 回答
```

---

## 3. 新增 / 修改文件清单

### 3.1 后端（新增 3 个，修改 1 个）

| 文件 | 说明 |
|------|------|
| `backend/src/services/llmToolDemoService.js` | **核心**：工具定义、执行、多轮对话循环 |
| `backend/src/controllers/llmToolDemoController.js` | HTTP 控制器 |
| `backend/src/routes/llmDemo.js` | 路由注册 |
| `backend/src/routes/index.js` | 挂载 `/llm-demo` 路由（修改） |

### 3.2 前端（新增 3 个，修改 3 个）

| 文件 | 说明 |
|------|------|
| `frontend/src/pages/LlmLearning.tsx` | 学习演示页面 |
| `frontend/src/api/llmDemo.ts` | API 客户端 |
| `frontend/src/types/llmDemo.ts` | TypeScript 类型 |
| `frontend/src/router/index.tsx` | 注册 `/llm-learning` 路由（修改） |
| `frontend/src/components/layout/AppLayout.tsx` | 侧边栏新增「LLM 学习」菜单（修改） |
| `frontend/src/assets/styles/global.css` | LLM 学习页样式（修改） |

---

## 4. 后端实现

### 4.1 工具定义

工具采用 OpenAI Function Calling 标准格式，通过 `tools` 参数传给模型：

```javascript
// backend/src/services/llmToolDemoService.js

const TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'get_resume_count',
      description: '获取当前用户的简历数量统计，包括总上传数、已解析数和本月上传数',
      parameters: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_analysis_report_count',
      description: '获取当前用户的分析报告（解析任务）数量，可按状态筛选',
      parameters: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: ['queued', 'processing', 'completed', 'failed'],
            description: '可选，按状态筛选：queued=排队中, processing=处理中, completed=已完成, failed=失败',
          },
        },
        required: [],
      },
    },
  },
];
```

### 4.2 工具执行器

模型返回 `tool_calls` 后，由后端本地执行，**不暴露给模型直接调用 HTTP**：

```javascript
async function executeTool(name, args, userId) {
  if (name === 'get_resume_count') {
    const stats = await resumeService.getStats(userId);
    return {
      totalResumes: stats.totalResumes,
      parsedResumes: stats.parsedResumes,
      monthlyUploads: stats.monthlyUploads,
    };
  }

  if (name === 'get_analysis_report_count') {
    const { status } = args || {};
    const result = await analysisService.listAnalysisHistory(userId, {
      page: 1,
      pageSize: 1,
      status: status || undefined,
    });
    return {
      total: result.total,
      statusFilter: status ? STATUS_LABELS[status] || status : '全部',
    };
  }

  return { error: `未知工具: ${name}` };
}
```

### 4.3 多轮对话循环（核心逻辑）

`chatWithTools` 实现标准的 **Agent Loop**：

```javascript
async function chatWithTools(userId, message) {
  ensureAiConfigured();
  const client = getAiClient();

  const messages = [
    {
      role: 'system',
      content:
        '你是一个简历分析平台的智能助手。当用户询问简历数量、分析报告数量等数据问题时，' +
        '必须先调用相应的工具获取真实数据，禁止凭空猜测数字。' +
        '如果用户同时问了多个问题，必须依次调用多个工具后再回答。',
    },
    { role: 'user', content: message },
  ];

  const steps = [];
  const MAX_ITERATIONS = 5;

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const response = await client.chat.completions.create({
      model: config.ai.model,
      messages,
      tools: TOOL_DEFINITIONS,
      tool_choice: 'auto',
      temperature: 0.3,
      max_tokens: 1024,
    });

    const assistantMessage = response.choices[0].message;

    // 模型决定调用工具
    if (assistantMessage.tool_calls?.length) {
      messages.push(assistantMessage);

      for (const toolCall of assistantMessage.tool_calls) {
        const fnName = toolCall.function.name;
        const fnArgs = JSON.parse(toolCall.function.arguments || '{}');

        // 记录调用步骤（供前端展示）
        steps.push({
          type: 'tool_call',
          toolName: fnName,
          toolArgs: fnArgs,
          content: `调用工具 ${fnName}(${JSON.stringify(fnArgs)})`,
        });

        const result = await executeTool(fnName, fnArgs, userId);

        steps.push({
          type: 'tool_result',
          toolName: fnName,
          content: JSON.stringify(result, null, 2),
          data: result,
        });

        // 将工具结果追加到对话上下文
        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        });
      }

      continue; // 继续下一轮，让模型处理工具结果
    }

    // 模型生成最终回答
    const answer = assistantMessage.content || '抱歉，我暂时无法回答这个问题。';
    steps.push({ type: 'assistant', content: answer });

    return {
      answer,
      steps,
      toolCallsCount: steps.filter((s) => s.type === 'tool_call').length,
    };
  }

  throw new Error('工具调用次数超过上限');
}
```

**关键点：**

- `tool_choice: 'auto'` — 模型自主决定是否调用工具
- 每轮若返回 `tool_calls`，执行工具后将 `role: tool` 消息追加到 `messages`，再发起下一轮请求
- 若返回普通 `content`，循环结束，返回最终回答
- `steps` 数组记录完整链路，供前端 Timeline 可视化

### 4.4 控制器

```javascript
// backend/src/controllers/llmToolDemoController.js

exports.tools = (_req, res) => {
  return success(res, llmToolDemoService.getToolDefinitions());
};

exports.chat = async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string' || !message.trim()) {
      return fail(res, 40001, '请输入问题', 400);
    }

    const result = await llmToolDemoService.chatWithTools(req.user.id, message.trim());
    return success(res, result);
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};
```

### 4.5 路由

```javascript
// backend/src/routes/llmDemo.js

router.use(authMiddleware);

router.get('/tools', llmToolDemoController.tools);
router.post('/chat', llmToolDemoController.chat);
```

```javascript
// backend/src/routes/index.js（修改）

router.use('/llm-demo', llmDemoRoutes);
```

---

## 5. API 接口

Base URL：`/api/v1`  
认证：需要 `Authorization: Bearer <token>`

### 5.1 获取工具定义

```
GET /api/v1/llm-demo/tools
```

**响应示例：**

```json
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "name": "get_resume_count",
      "description": "获取当前用户的简历数量统计，包括总上传数、已解析数和本月上传数",
      "parameters": { "type": "object", "properties": {}, "required": [] }
    },
    {
      "name": "get_analysis_report_count",
      "description": "获取当前用户的分析报告（解析任务）数量，可按状态筛选",
      "parameters": { "type": "object", "properties": { "status": { ... } }, "required": [] }
    }
  ]
}
```

### 5.2 对话（含工具调用）

```
POST /api/v1/llm-demo/chat
Content-Type: application/json

{ "message": "告诉我简历总数和已完成的分析报告数量" }
```

**响应示例：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "answer": "您共有 5 份简历，其中已完成 3 份分析报告。",
    "toolCallsCount": 2,
    "steps": [
      {
        "type": "tool_call",
        "toolName": "get_resume_count",
        "toolArgs": {},
        "content": "调用工具 get_resume_count({})"
      },
      {
        "type": "tool_result",
        "toolName": "get_resume_count",
        "content": "{\n  \"totalResumes\": 5,\n  \"parsedResumes\": 3,\n  \"monthlyUploads\": 2\n}",
        "data": { "totalResumes": 5, "parsedResumes": 3, "monthlyUploads": 2 }
      },
      {
        "type": "tool_call",
        "toolName": "get_analysis_report_count",
        "toolArgs": { "status": "completed" },
        "content": "调用工具 get_analysis_report_count({\"status\":\"completed\"})"
      },
      {
        "type": "tool_result",
        "toolName": "get_analysis_report_count",
        "content": "{\n  \"total\": 3,\n  \"statusFilter\": \"已完成\"\n}",
        "data": { "total": 3, "statusFilter": "已完成" }
      },
      {
        "type": "assistant",
        "content": "您共有 5 份简历，其中已完成 3 份分析报告。"
      }
    ]
  }
}
```

**错误码：**

| code | 说明 |
|------|------|
| 40001 | 未输入问题 |
| 50003 | 未配置 `AI_API_KEY` |
| 50004 | 工具调用轮次超过上限（5 次） |

---

## 6. 前端实现

### 6.1 类型定义

```typescript
// frontend/src/types/llmDemo.ts

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LlmDemoStep {
  type: 'tool_call' | 'tool_result' | 'assistant';
  toolName?: string;
  toolArgs?: Record<string, unknown>;
  content: string;
  data?: Record<string, unknown>;
}

export interface LlmDemoChatResult {
  answer: string;
  steps: LlmDemoStep[];
  toolCallsCount: number;
}
```

### 6.2 API 客户端

```typescript
// frontend/src/api/llmDemo.ts

export const llmDemoApi = {
  tools() {
    return request<ToolDefinition[]>({ method: 'GET', url: '/llm-demo/tools' });
  },

  chat(message: string) {
    return request<LlmDemoChatResult>({
      method: 'POST',
      url: '/llm-demo/chat',
      data: { message },
      timeout: 60000,
    });
  },
};
```

### 6.3 页面结构

`LlmLearning.tsx` 分为三个区域：

| 区域 | 内容 |
|------|------|
| 左侧 | 可用工具列表 + 预设问题快捷按钮 |
| 右侧上方 | 对话历史 + **完整调用链路**（Timeline） |
| 右侧下方 | 输入框 |

**调用链路展示逻辑：**

```typescript
// 将 steps 转为 Ant Design Timeline items
function buildTimelineItems(steps: LlmDemoStep[]) {
  const chainSteps = steps.filter((s) => s.type !== 'assistant');

  return chainSteps.map((step, index) => {
    if (step.type === 'tool_call') {
      return {
        color: 'blue',
        dot: <ToolOutlined />,
        children: (/* 工具名 + 参数 JSON */),
      };
    }
    return {
      color: 'green',
      dot: <CheckCircleOutlined />,
      children: (/* 工具返回 JSON */),
    };
  });
}
```

**MessageBubble 渲染顺序：**

1. 「完整调用链路」卡片（Timeline，含流程提示）
2. 「最终回答」分隔线
3. 模型回答文本

若 `toolCallsCount === 0`，显示「本次未触发工具调用」警告。

### 6.4 路由与导航

```typescript
// frontend/src/router/index.tsx

{ path: '/llm-learning', element: <LlmLearningPage /> },
```

```typescript
// frontend/src/components/layout/AppLayout.tsx

{ key: '/llm-learning', icon: <ExperimentOutlined />, label: 'LLM 学习' },
```

---

## 7. 与现有 AI 能力的对比

项目中已有两处 LLM 调用，均使用 **JSON Mode**，无工具调用：

| 模块 | 文件 | 模式 | 用途 |
|------|------|------|------|
| 简历解析 | `services/aiParser.js` | `response_format: { type: 'json_object' }` | 提取结构化简历数据 |
| 岗位匹配 | `services/jdMatchService.js` | 同上 | 生成匹配分数和建议 |

**LLM 工具调用模块**是第三种模式：

| 对比项 | JSON Mode | Function Calling |
|--------|-----------|------------------|
| 输出 | 固定 JSON Schema | 模型决定调用哪个函数 |
| 数据获取 | Prompt 内嵌文本 | 运行时调用后端 API |
| 多步推理 | 单次请求 | 多轮循环（Agent Loop） |
| 适用场景 | 结构化提取 | 动态查询、多工具编排 |

---

## 8. 配置与运行

### 8.1 环境变量

复用现有 AI 配置（`backend/.env`）：

```env
AI_API_KEY=sk-xxx
AI_API_BASE_URL=https://api.deepseek.com
AI_MODEL=deepseek-chat
```

### 8.2 启动

```bash
# 后端
cd backend && npm run dev

# 前端
cd frontend && npm run dev
```

访问 `http://localhost:5173/llm-learning`（需登录）。

---

## 9. 扩展指南

### 9.1 新增工具

1. 在 `TOOL_DEFINITIONS` 数组中添加函数定义
2. 在 `executeTool()` 中添加对应分支
3. 前端 `TOOL_LABELS` 中添加中文名（可选）

示例：新增「获取最近上传的简历」工具

```javascript
// 1. 工具定义
{
  type: 'function',
  function: {
    name: 'get_recent_resumes',
    description: '获取最近上传的简历列表',
    parameters: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: '返回条数，默认 5' },
      },
    },
  },
}

// 2. 执行器
if (name === 'get_recent_resumes') {
  const { limit = 5 } = args || {};
  const result = await resumeService.listResumes(userId, { page: 1, pageSize: limit });
  return { resumes: result.list.map(r => r.originalFilename) };
}
```

### 9.2 注意事项

- 工具数量增多时，注意 `description` 写清楚，帮助模型正确选择
- `MAX_ITERATIONS` 防止无限循环，生产环境建议加超时
- 工具执行应复用现有 Service 层，保持权限隔离（`userId` 从 JWT 获取）
- 敏感操作（删除、修改）不建议暴露为 LLM 工具

---

## 10. 相关文件速查

```
PDF-resume-analysis/
├── backend/src/
│   ├── services/llmToolDemoService.js    # 核心：工具定义 + Agent Loop
│   ├── controllers/llmToolDemoController.js
│   ├── routes/llmDemo.js
│   └── routes/index.js                   # 挂载 /llm-demo
├── frontend/src/
│   ├── pages/LlmLearning.tsx             # 学习演示页
│   ├── api/llmDemo.ts                    # API 客户端
│   ├── types/llmDemo.ts                  # 类型定义
│   ├── router/index.tsx                  # /llm-learning 路由
│   ├── components/layout/AppLayout.tsx   # 侧边栏菜单
│   └── assets/styles/global.css          # .llm-demo-* 样式
└── docs/
    └── LLM_TOOL_CALLING.md               # 本文档
```

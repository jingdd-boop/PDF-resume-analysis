# Phase 2 技术方案：PDF 上传与解析

> 版本：v1.0  
> 日期：2026-06-22  
> 前置依赖：Phase 1（用户体系、基础布局）已完成  
> 范围：PDF 上传 → 文本提取 → 结构化字段识别 → 结果展示与历史记录  
> **本阶段不含**：综合评分、JD 匹配、可视化图表（归属 Phase 3）

---

## 1. 目标与边界

### 1.1 Phase 2 交付目标

| 能力 | 说明 |
|------|------|
| PDF 上传 | 用户可上传 PDF 简历，服务端校验并持久化 |
| 文本提取 | 从 PDF 中提取可读纯文本 |
| 结构化识别 | 将纯文本映射为标准 JSON 字段（姓名、经历、技能等） |
| 任务追踪 | 异步处理，前端可查询解析进度 |
| 结果展示 | 分析详情页展示结构化数据 |
| 历史记录 | 列表查看已上传/已解析的简历 |

### 1.2 不在本阶段范围

- 综合评分、优劣势 AI 点评（Phase 3）
- JD 岗位匹配（Phase 3）
- 报告 PDF/Word 导出
- 批量上传、多简历对比

---

## 2. 整体流程

```
用户选择 PDF
    │
    ▼
前端 Upload 组件 ──POST /resumes/upload──▶ Express + Multer
    │                                         │
    │                                         ├─ 文件校验（类型/大小/页数）
    │                                         ├─ MD5 去重
    │                                         ├─ 写入磁盘 uploads/resumes/
    │                                         └─ 创建 resumes 记录 (status: pending)
    │                                         │
    │                                         ▼
    │                                    创建 analysis_task (status: queued)
    │                                         │
    │                                         ▼
    │                              ┌── 异步 Worker 队列 ──┐
    │                              │  1. PDF 文本提取      │
    │                              │  2. 文本预处理        │
    │                              │  3. AI 结构化解析     │
    │                              │  4. 结果校验 & 入库   │
    │                              └──────────────────────┘
    │                                         │
    ▼                                         ▼
前端轮询 GET /analysis/:taskId ◀──── analysis_results.parsed_data
    │
    ▼
分析详情页 / 历史列表
```

---

## 3. PDF 文本提取方案

### 3.1 简历 PDF 的两种类型

| 类型 | 特征 | 占比（经验值） | 提取难度 |
|------|------|----------------|----------|
| **文本型 PDF** | 可复制文字，由 Word/LaTeX 等导出 | ~70% | 低 |
| **图片型 PDF** | 扫描件或纯图片排版，无可选文字层 | ~30% | 高，需 OCR |

Phase 2 采用 **「文本提取优先 + OCR 降级」** 策略：先尝试纯文本提取，失败或文本过少时自动走 OCR。

### 3.2 文本提取工具对比

| 工具 | 语言/环境 | 原理 | 优点 | 缺点 | 推荐度 |
|------|-----------|------|------|------|--------|
| **pdf-parse** | Node.js | 基于 pdf.js 提取 text content | 接入简单，纯 JS，无系统依赖 | 复杂排版易乱序；图片型 PDF 无效 | ⭐⭐⭐⭐⭐ 主选 |
| **pdfjs-dist** | Node.js / 浏览器 | Mozilla PDF.js 官方库 | 可控性强，可逐页提取、获取坐标 | API 较底层，需自行封装 | ⭐⭐⭐⭐ 备选/增强 |
| **pdf2json** | Node.js | 解析 PDF 对象树为 JSON | 可保留部分布局信息 | 维护较少，中文支持一般 | ⭐⭐⭐ |
| **Apache Tika** | Java 服务 | 独立文档解析引擎 | 格式支持广，准确率高 | 需部署 Java 服务，架构变重 | ⭐⭐ 后期可选 |
| **PyMuPDF (fitz)** | Python 微服务 | C 底层，速度快 | 提取质量高，支持图片渲染 | 需 Python 侧车服务 | ⭐⭐⭐ 后期可选 |

**Phase 2 选型：`pdf-parse`（主） + `pdfjs-dist`（增强页数/逐页提取）**

理由：
- 与现有 Express 技术栈一致，零额外服务
- 社区广泛使用，满足大部分文本型简历
- 若后续质量不足，可平滑升级为 Python 微服务或 Tika

### 3.3 文本提取实现细节

#### 3.3.1 主流程（pdf-parse）

```javascript
// 伪代码 — backend/src/utils/pdfExtractor.js
const pdfParse = require('pdf-parse');
const fs = require('fs');

async function extractText(filePath) {
  const buffer = fs.readFileSync(filePath);
  const result = await pdfParse(buffer, {
    max: 10,  // 最多解析 10 页，防止超大文件
  });

  return {
    text: result.text,       // 纯文本
    pageCount: result.numpages,
    info: result.info,       // PDF 元数据（Title, Author 等）
  };
}
```

#### 3.3.2 提取质量检测

提取完成后需判断文本是否「可用」，避免将空文本送入 AI：

| 检测项 | 阈值 | 不通过时动作 |
|--------|------|--------------|
| 文本总长度 | < 50 字符 | 判定为图片型 PDF，走 OCR |
| 有效字符比例 | 乱码/空白 > 80% | 走 OCR |
| 页数 | > 10 页 | 拒绝处理，返回错误 |
| 是否含中文/英文 | 无任何 CJK 或 Latin 字符 | 走 OCR |

```javascript
function isTextValid(text) {
  const cleaned = text.replace(/\s/g, '');
  if (cleaned.length < 50) return false;

  const validChars = cleaned.match(/[\u4e00-\u9fa5a-zA-Z0-9]/g);
  const ratio = (validChars?.length || 0) / cleaned.length;
  return ratio > 0.2;
}
```

#### 3.3.3 OCR 降级方案（图片型 PDF）

| OCR 方案 | 类型 | 优点 | 缺点 | Phase 2 建议 |
|----------|------|------|------|--------------|
| **Tesseract.js** | 本地 Node.js | 免费、离线、无 API 成本 | 中文识别率一般，速度较慢 | 开发环境可用 |
| **阿里云 OCR** | 云服务 | 中文识别率高 | 按量计费，需 AK/SK | 生产推荐 |
| **腾讯云 OCR** | 云服务 | 同上 | 同上 | 生产备选 |
| **PaddleOCR** | Python 服务 | 中文效果优秀，开源 | 需 GPU/CPU 服务 | 后期自建 |

**Phase 2 降级策略：**

```
文本提取结果
    │
    ├─ 有效 ──▶ 进入 AI 结构化
    │
    └─ 无效 ──▶ Tesseract.js（开发）/ 云 OCR（生产）
                    │
                    ├─ 成功 ──▶ 进入 AI 结构化
                    └─ 失败 ──▶ 任务标记 failed，提示用户重新上传可复制文本的 PDF
```

**Tesseract.js 接入要点：**
- 安装 `@napi-rs/canvas` 或使用 `pdfjs-dist` 将 PDF 每页渲染为 PNG
- 语言包：`chi_sim`（简体中文）+ `eng`（英文）
- 逐页 OCR 后拼接文本

```javascript
// 伪代码 — OCR 降级
const { createWorker } = require('tesseract.js');
const { renderPageToImage } = require('./pdfRenderer'); // pdfjs-dist 渲染

async function ocrExtract(filePath) {
  const worker = await createWorker('chi_sim+eng');
  const pages = await renderPageToImage(filePath); // 返回 [buffer, buffer, ...]
  const texts = [];

  for (const img of pages) {
    const { data: { text } } = await worker.recognize(img);
    texts.push(text);
  }

  await worker.terminate();
  return texts.join('\n\n--- 分页 ---\n\n');
}
```

### 3.4 文本预处理（送入 AI 前）

原始提取文本通常存在多余空白、乱序等问题，需清洗：

| 步骤 | 方法 | 目的 |
|------|------|------|
| 空白规范化 | `\s+` → 单空格，去除首尾空白 | 减少 Token 消耗 |
| 分页标记 | 保留 `\n\n` 作为段落分隔 | 帮助 AI 理解结构 |
| 特殊字符过滤 | 去除不可见 Unicode、控制字符 | 避免 AI 解析异常 |
| 长度截断 | 超过 8000 字符时截取前 8000 | 控制 API 成本（约 2000 Token） |
| 敏感信息保留 | 不过滤手机号/邮箱 | 结构化需要这些字段 |

```javascript
function preprocessText(rawText) {
  return rawText
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')  // 去除控制字符
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')                      // 多余空行
    .replace(/[ \t]+/g, ' ')                          // 多余空格
    .trim()
    .slice(0, 8000);                                  // 截断
}
```

---

## 4. 结构化字段识别方案

### 4.1 方案对比

| 方案 | 原理 | 优点 | 缺点 | 适用 |
|------|------|------|------|------|
| **纯规则/NLP** | 正则 + 关键词 + NER | 无 API 成本，响应快 | 简历格式多样，准确率低（~60%） | 不推荐作为主方案 |
| **纯 AI（LLM）** | 大模型 + Prompt + JSON Schema | 格式适应性强，准确率高（~90%+） | 有 API 成本，速度 5-15s | **Phase 2 主选** |
| **混合方案** | 规则预处理 + AI 精修 | 成本与准确率平衡 | 实现复杂度中等 | 后期优化方向 |

**Phase 2 选型：纯 AI（LLM）+ JSON Schema 约束输出**

理由：简历格式极度不统一（表格型、分栏型、中英文混合），规则难以覆盖；LLM 对非结构化文本的理解能力已足够支撑 MVP。

### 4.2 AI 服务选型

| 服务 | 模型示例 | JSON Mode | 中文能力 | 成本 | 推荐 |
|------|----------|-----------|----------|------|------|
| **OpenAI** | gpt-4o-mini | ✅ response_format | 优秀 | $0.15/1M input | 海外部署首选 |
| **DeepSeek** | deepseek-chat | ✅ JSON Output | 优秀 | 极低 | **国内首选** |
| **通义千问** | qwen-plus | ✅ | 优秀 | 低 | 国内备选 |
| **智谱 GLM** | glm-4-flash | ✅ | 良好 | 低 | 国内备选 |
| **Moonshot** | moonshot-v1-8k | ✅ | 良好 | 中 | 长文本备选 |

**Phase 2 建议：DeepSeek API（国内）或 OpenAI gpt-4o-mini（海外）**

两者均支持 OpenAI 兼容接口，后端可用统一 SDK 接入：

```javascript
// 使用 OpenAI SDK 统一接入（兼容 DeepSeek / 通义等）
const OpenAI = require('openai');

const client = new OpenAI({
  apiKey: process.env.AI_API_KEY,
  baseURL: process.env.AI_API_BASE_URL, // DeepSeek: https://api.deepseek.com
});
```

### 4.3 Prompt 工程设计

#### 4.3.1 System Prompt

```
你是一位专业的简历解析助手。你的任务是从用户提供的简历纯文本中，提取结构化信息。

要求：
1. 严格按照指定的 JSON Schema 输出，不要添加任何额外字段
2. 无法识别的字段设为 null 或空数组，不要猜测
3. 日期格式统一为 YYYY-MM，「至今」保留为「至今」
4. 手机号、邮箱按原文提取，不做脱敏
5. 技能列表去重，保留原文表述
6. 只输出 JSON，不要输出任何解释文字
```

#### 4.3.2 User Prompt 模板

```
请从以下简历文本中提取结构化信息：

---
{preprocessed_text}
---

请输出 JSON，格式如下：
{json_schema}
```

#### 4.3.3 JSON Schema（输出约束）

```json
{
  "basicInfo": {
    "name": "string | null",
    "phone": "string | null",
    "email": "string | null",
    "location": "string | null",
    "gender": "string | null",
    "birthDate": "string | null",
    "yearsOfExperience": "number | null"
  },
  "education": [
    {
      "school": "string",
      "major": "string | null",
      "degree": "string | null",
      "startDate": "string | null",
      "endDate": "string | null"
    }
  ],
  "workExperience": [
    {
      "company": "string",
      "position": "string | null",
      "startDate": "string | null",
      "endDate": "string | null",
      "description": "string | null"
    }
  ],
  "projects": [
    {
      "name": "string",
      "role": "string | null",
      "startDate": "string | null",
      "endDate": "string | null",
      "description": "string | null",
      "techStack": ["string"]
    }
  ],
  "skills": ["string"],
  "certifications": ["string"],
  "languages": ["string"],
  "summary": "string | null"
}
```

#### 4.3.4 API 调用方式

**方式 A：OpenAI JSON Mode（推荐）**

```javascript
const response = await client.chat.completions.create({
  model: process.env.AI_MODEL,           // 'deepseek-chat' 或 'gpt-4o-mini'
  response_format: { type: 'json_object' },
  messages: [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userPrompt },
  ],
  temperature: 0.1,   // 低温度，提高确定性
  max_tokens: 4096,
});

const parsed = JSON.parse(response.choices[0].message.content);
```

**方式 B：Function Calling（备选）**

适用于需要更强结构约束的场景，将 JSON Schema 定义为 function parameters。

### 4.4 AI 输出校验

LLM 输出需经过服务端校验，防止脏数据入库：

| 校验项 | 规则 | 失败处理 |
|--------|------|----------|
| JSON 合法性 | `JSON.parse` 不报错 | 重试 1 次（调整 Prompt） |
| 必填结构 | 必须含 `basicInfo` 对象 | 重试 |
| 字段类型 | education/workExperience 必须为数组 | 自动修正或置空 |
| 手机号格式 | 正则 `/^1[3-9]\d{9}$/`（可选校验） | 保留原值，标记低置信 |
| 邮箱格式 | 正则校验 | 保留原值 |
| Token 用量 | 记录 input/output tokens | 用于成本监控 |

```javascript
const Ajv = require('ajv');
const ajv = new Ajv();

const resumeSchema = { /* JSON Schema 定义 */ };
const validate = ajv.compile(resumeSchema);

function validateParsedData(data) {
  const valid = validate(data);
  if (!valid) {
    return { ok: false, errors: validate.errors };
  }
  return { ok: true, data };
}
```

### 4.5 失败重试策略

```
AI 调用
  │
  ├─ 成功 & 校验通过 ──▶ 写入 analysis_results
  │
  ├─ JSON 解析失败 ──▶ 重试（最多 2 次，Prompt 追加「请严格输出 JSON」）
  │
  ├─ 校验失败 ──▶ 重试 1 次
  │
  └─ 3 次均失败 ──▶ task.status = failed，记录 error_message
```

---

## 5. 文件上传方案

### 5.1 上传工具：Multer

| 配置项 | 值 | 说明 |
|--------|-----|------|
| 库 | `multer` | Express 生态标准文件上传中间件 |
| 存储方式 | `diskStorage` | 存本地磁盘，后期可换 S3/OSS |
| 文件命名 | `{uuid}.pdf` | 避免中文/特殊字符问题 |
| 大小限制 | 10 MB | `limits.fileSize` |
| 数量限制 | 1 | 单次上传 1 个文件 |

```javascript
// 伪代码 — backend/src/middleware/upload.js
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const storage = multer.diskStorage({
  destination: process.env.UPLOAD_DIR,
  filename: (_req, file, cb) => {
    cb(null, `${uuidv4()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('仅支持 PDF 文件'));
    }
  },
});
```

### 5.2 上传校验流程

```
接收文件
  │
  ├─ MIME 类型 = application/pdf ？ ──否──▶ 400 错误
  ├─ 文件大小 ≤ 10MB ？ ──否──▶ 400 错误
  ├─ 计算 MD5 ──▶ 同用户下是否重复 ？ ──是──▶ 409 重复提示
  ├─ pdf-parse 读取页数 ──▶ 页数 ≤ 10 ？ ──否──▶ 400 错误
  │
  └─ 全部通过 ──▶ 保存文件 + 创建数据库记录
```

### 5.3 文件存储规划

```
backend/uploads/resumes/
  └── {user_id}/
        └── {uuid}.pdf
```

- 按用户 ID 分子目录，便于管理和清理
- 生产环境可替换为阿里云 OSS / AWS S3（只需替换 storage engine）

---

## 6. 异步任务队列

### 6.1 为什么需要异步

PDF 解析 + AI 调用耗时 5-30 秒，不能阻塞 HTTP 请求。上传接口应 **立即返回 taskId**，后台异步处理。

### 6.2 队列方案对比

| 方案 | 依赖 | 复杂度 | 可靠性 | Phase 2 建议 |
|------|------|--------|--------|--------------|
| **setImmediate / Promise** | 无 | 最低 | 进程重启丢任务 | 本地开发可用 |
| **Bull + Redis** | Redis | 中 | 持久化、重试、监控 | **生产推荐** |
| **BullMQ** | Redis | 中 | Bull 升级版 | 生产备选 |
| **RabbitMQ** | RabbitMQ | 高 | 企业级 | 过度设计 |

**Phase 2 分阶段：**

- **开发阶段**：进程内简单队列（`setImmediate`），零依赖，快速迭代
- **上线前**：切换为 Bull + Redis，支持持久化与 need to retry、并发控制

### 6.3 任务状态机

```
queued ──▶ processing ──▶ completed
                │
                └──▶ failed ──▶ (用户手动 retry) ──▶ queued
```

| 状态 | 含义 | 触发条件 |
|------|------|----------|
| `queued` | 排队等待 | 上传成功后创建 |
| `processing` | 正在处理 | Worker 开始消费 |
| `completed` | 处理完成 | 结构化数据入库成功 |
| `failed` | 处理失败 | 提取/OCR/AI 任一步骤失败 |

### 6.4 Worker 处理流程

```javascript
// 伪代码 — backend/src/services/analysisWorker.js
async function processTask(taskId) {
  const task = await AnalysisTask.findByPk(taskId);
  await task.update({ status: 'processing', started_at: new Date() });

  try {
    const resume = await Resume.findByPk(task.resume_id);

    // Step 1: 文本提取
    await resume.update({ status: 'parsing' });
    let rawText = await extractText(resume.file_path);

    // Step 2: 质量检测 → OCR 降级
    if (!isTextValid(rawText)) {
      rawText = await ocrExtract(resume.file_path);
    }
    if (!isTextValid(rawText)) {
      throw new Error('无法从 PDF 中提取有效文本');
    }

    // Step 3: 预处理
    const cleanText = preprocessText(rawText);

    // Step 4: AI 结构化
    const parsedData = await aiParseResume(cleanText);

    // Step 5: 校验 & 入库
    const { ok, data, errors } = validateParsedData(parsedData);
    if (!ok) throw new Error(`结构化校验失败: ${JSON.stringify(errors)}`);

    await AnalysisResult.create({
      task_id: taskId,
      parsed_data: data,
    });

    await resume.update({ status: 'parsed' });
    await task.update({ status: 'completed', completed_at: new Date() });

  } catch (error) {
    await task.update({
      status: 'failed',
      error_message: error.message,
      completed_at: new Date(),
    });
    await Resume.update({ status: 'failed' }, { where: { id: task.resume_id } });
  }
}
```

---

## 7. 数据库设计（Phase 2 增量）

### 7.1 新增表

在 Phase 1 `users` 表基础上，新增 3 张表（`resumes`、`analysis_tasks`、`analysis_results`），SQL 见 `database/schemas/002_resumes_analysis.sql`。

#### resumes — 简历文件表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 主键 |
| user_id | BIGINT FK → users.id | 所属用户 |
| original_filename | VARCHAR(255) | 原始文件名 |
| stored_filename | VARCHAR(255) | 存储文件名（UUID） |
| file_path | VARCHAR(500) | 磁盘路径 |
| file_size | INT | 字节数 |
| file_hash | VARCHAR(64) | MD5，去重用 |
| page_count | INT | PDF 页数 |
| raw_text | MEDIUMTEXT NULL | 提取的原始文本（可选存储，便于调试） |
| status | ENUM | `pending` / `parsing` / `parsed` / `failed` |
| created_at | DATETIME | 上传时间 |
| updated_at | DATETIME | 更新时间 |

#### analysis_tasks — 分析任务表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 主键 |
| resume_id | BIGINT FK → resumes.id | 关联简历 |
| user_id | BIGINT FK → users.id | 关联用户 |
| task_type | ENUM | `parse`（Phase 2 仅解析）/ `full` / `jd_match` |
| status | ENUM | `queued` / `processing` / `completed` / `failed` |
| error_message | TEXT NULL | 失败原因 |
| retry_count | TINYINT DEFAULT 0 | 已重试次数 |
| started_at | DATETIME NULL | 开始时间 |
| completed_at | DATETIME NULL | 完成时间 |
| created_at | DATETIME | 创建时间 |

#### analysis_results — 分析结果表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 主键 |
| task_id | BIGINT FK UNIQUE → analysis_tasks.id | 一对一 |
| parsed_data | JSON | 结构化简历数据 |
| extract_method | ENUM | `pdf-parse` / `ocr` — 标记提取方式 |
| ai_model | VARCHAR(50) NULL | 使用的 AI 模型 |
| ai_tokens_used | INT NULL | Token 消耗 |
| created_at | DATETIME | 创建时间 |

### 7.2 ER 关系

```
users ──1:N──▶ resumes ──1:N──▶ analysis_tasks ──1:1──▶ analysis_results
  │                │                    │
  └────────────────┴────────────────────┘
                  user_id
```

---

## 8. API 接口设计（Phase 2 增量）

> 基础路径：`/api/v1`，均需 JWT 鉴权

### 8.1 简历接口

| 方法 | 路径 | 说明 | 请求 | 响应 |
|------|------|------|------|------|
| POST | `/resumes/upload` | 上传 PDF | `multipart/form-data`，字段 `file` | `{ resumeId, taskId }` |
| GET | `/resumes` | 简历列表 | `?page=1&pageSize=10&status=` | 分页列表 |
| GET | `/resumes/:id` | 简历详情 | — | 简历元信息 + 最新任务状态 |
| DELETE | `/resumes/:id` | 删除简历 | — | 软删除，同时删文件 |

### 8.2 分析接口

| 方法 | 路径 | 说明 | 响应 |
|------|------|------|------|
| GET | `/analysis/:taskId` | 查询任务状态 | `{ status, parsedData?, errorMessage? }` |
| GET | `/analysis` | 分析历史 | 分页列表，含 parsed_data 摘要 |
| POST | `/analysis/:taskId/retry` | 失败重试 | 重新入队 |

### 8.3 上传接口响应示例

```json
// POST /resumes/upload — 成功
{
  "code": 0,
  "message": "上传成功，正在解析",
  "data": {
    "resumeId": 1,
    "taskId": 1,
    "filename": "张三_前端工程师.pdf",
    "pageCount": 2
  }
}
```

### 8.4 任务查询响应示例

```json
// GET /analysis/1 — 处理中
{
  "code": 0,
  "data": {
    "taskId": 1,
    "status": "processing",
    "resumeId": 1,
    "createdAt": "2026-06-22T10:00:00Z"
  }
}

// GET /analysis/1 — 已完成
{
  "code": 0,
  "data": {
    "taskId": 1,
    "status": "completed",
    "resumeId": 1,
    "parsedData": {
      "basicInfo": { "name": "张三", "phone": "138...", "email": "..." },
      "education": [...],
      "workExperience": [...],
      "skills": ["React", "TypeScript"]
    },
    "extractMethod": "pdf-parse",
    "completedAt": "2026-06-22T10:00:15Z"
  }
}
```

---

## 9. 前端方案

### 9.1 页面改造

| 页面 | 改造内容 |
|------|----------|
| **Upload** | 接入真实上传 API，展示进度步骤条 |
| **History** | 表格展示简历列表，状态标签，跳转详情 |
| **AnalysisDetail**（新增） | 展示结构化解析结果 |
| **Dashboard** | 统计数字接入真实 API |

### 9.2 Upload 页交互流程

```
选择 PDF ──▶ 前端校验（类型/大小）
    │
    ▼
调用 POST /resumes/upload（显示上传进度条）
    │
    ▼
获得 taskId ──▶ 展示步骤条：上传 ✓ → 解析中… → 完成
    │
    ▼
轮询 GET /analysis/:taskId（每 2 秒，最多 60 次）
    │
    ├─ processing ──▶ 继续轮询
    ├─ completed ──▶ 跳转 /analysis/:taskId 详情页
    └─ failed ──▶ 展示错误 + 重试按钮
```

### 9.3 关键组件

| 组件 | 位置 | 功能 |
|------|------|------|
| `PdfUploader` | `components/resume/PdfUploader.tsx` | 封装 Ant Design Upload.Dragger，对接 API |
| `AnalysisProgress` | `components/resume/AnalysisProgress.tsx` | Steps 步骤条（上传→解析→完成） |
| `ResumeBasicInfo` | `components/resume/ResumeBasicInfo.tsx` | 基本信息 Descriptions 展示 |
| `ExperienceTimeline` | `components/resume/ExperienceTimeline.tsx` | 工作/教育经历 Timeline |
| `SkillTags` | `components/resume/SkillTags.tsx` | 技能 Tag 列表 |
| `AnalysisDetailPage` | `pages/AnalysisDetail.tsx` | 分析详情页 |

### 9.4 轮询 Hook

```typescript
// 伪代码 — hooks/useAnalysisPolling.ts
function useAnalysisPolling(taskId: number | null) {
  // 每 2 秒请求 GET /analysis/:taskId
  // status === 'completed' | 'failed' 时停止
  // 最多轮询 60 次（2 分钟超时）
  return { status, parsedData, error, isPolling };
}
```

---

## 10. 后端模块划分

```
backend/src/
├── middleware/
│   └── upload.js              # Multer 配置
├── models/
│   ├── Resume.js
│   ├── AnalysisTask.js
│   └── AnalysisResult.js
├── services/
│   ├── resumeService.js       # 上传、列表、删除
│   ├── pdfExtractor.js        # PDF 文本提取
│   ├── pdfRenderer.js         # PDF 页面渲染（OCR 用）
│   ├── ocrService.js          # Tesseract / 云 OCR
│   ├── textPreprocessor.js    # 文本清洗
│   ├── aiParser.js            # AI 结构化调用
│   ├── analysisWorker.js      # 异步任务 Worker
│   └── analysisService.js     # 任务查询、重试
├── controllers/
│   ├── resumeController.js
│   └── analysisController.js
├── routes/
│   ├── resumes.js
│   └── analysis.js
└── utils/
    ├── fileHash.js            # MD5 计算
    └── schemaValidator.js     # Ajv JSON 校验
```

---

## 11. 依赖清单

### 11.1 后端新增依赖

| 包名 | 用途 |
|------|------|
| `multer` | 文件上传 |
| `uuid` | 文件唯一命名 |
| `pdf-parse` | PDF 文本提取 |
| `pdfjs-dist` | PDF 渲染（OCR 降级用） |
| `tesseract.js` | 本地 OCR（开发环境） |
| `openai` | AI API 调用（兼容 DeepSeek 等） |
| `ajv` | JSON Schema 校验 |
| `bull` | 任务队列（生产环境，可选） |

### 11.2 环境变量增量

```env
# 文件上传
UPLOAD_DIR=./uploads/resumes
MAX_FILE_SIZE=10485760
MAX_PAGE_COUNT=10

# AI 服务
AI_API_KEY=sk-xxx
AI_API_BASE_URL=https://api.deepseek.com
AI_MODEL=deepseek-chat

# OCR（可选，生产环境）
OCR_PROVIDER=tesseract          # tesseract | aliyun | tencent
ALIYUN_OCR_ACCESS_KEY=
ALIYUN_OCR_SECRET_KEY=

# 队列（生产环境）
REDIS_URL=redis://localhost:6379
```

---

## 12. 错误处理

| 场景 | 错误码 | 用户提示 |
|------|--------|----------|
| 非 PDF 文件 | 40001 | 仅支持 PDF 格式 |
| 文件过大 | 40001 | 文件大小不能超过 10MB |
| 页数过多 | 40001 | 简历页数不能超过 10 页 |
| 重复上传 | 40009 | 该文件已上传过 |
| 文本提取失败 | 50002 | 无法读取 PDF 内容，请确认文件未损坏 |
| OCR 失败 | 50002 | 该 PDF 为图片格式且识别失败，请上传可复制文本的版本 |
| AI 调用失败 | 50003 | 智能解析暂时不可用，请稍后重试 |
| AI 输出校验失败 | 50003 | 解析结果异常，请点击重试 |
| 任务不存在 | 40401 | 分析任务不存在 |

---

## 13. 性能与成本估算

### 13.1 单次解析耗时

| 步骤 | 耗时 |
|------|------|
| 文件上传 | 0.5-2s（取决于网络） |
| PDF 文本提取 | 0.5-2s |
| OCR 降级（若触发） | 5-15s |
| AI 结构化 | 3-10s |
| **总计（文本型）** | **约 5-15s** |
| **总计（图片型）** | **约 15-30s** |

### 13.2 AI API 成本（DeepSeek 示例）

| 项目 | 估算 |
|------|------|
| 输入 Token | ~1500（简历文本） |
| 输出 Token | ~800（JSON 结果） |
| 单次成本 | ≈ ¥0.003 |
| 1000 次/月 | ≈ ¥3 |

---

## 14. 开发排期（2 周）

### 第 1 周：后端 + 数据库

| 天 | 任务 |
|----|------|
| D1 | 数据库建表（3 张新表）+ Sequelize Model |
| D2 | Multer 上传接口 + 文件校验 + MD5 去重 |
| D3 | pdf-parse 文本提取 + 质量检测 + 文本预处理 |
| D4 | AI 结构化接入（Prompt + JSON Schema + 校验） |
| D5 | 异步 Worker + 任务状态机 + 查询/重试 API |

### 第 2 周：前端 + 联调

| 天 | 任务 |
|----|------|
| D6 | PdfUploader 组件 + 上传 API 对接 |
| D7 | AnalysisProgress 轮询 + 步骤条 | |
| D8 | AnalysisDetail 详情页 + 结构化展示组件 | |
| D9 | History 历史列表 + Dashboard 统计 | |
| D10 | 端到端联调 + OCR 降级测试 + 异常场景 | |

---

## 15. 测试要点

| 测试类型 | 用例 |
|----------|------|
| 上传校验 | 非 PDF、超大文件、超页数、空文件 |
| 文本提取 | 标准 Word 导出 PDF、多栏排版 PDF、中英文混合 |
| OCR 降级 | 扫描件 PDF、截图转 PDF |
| AI 结构化 | 完整简历、缺少部分字段、纯英文简历 |
| 异步任务 | 正常完成、AI 超时、进程重启后恢复 |
| 重复上传 | 同文件 MD5 去重 |
| 并发 | 5 用户同时上传 |

**测试样本建议**：准备 5 份不同格式的真实简历 PDF（表格型、分栏型、中文、英文、扫描件各 1 份）。

---

## 16. 风险与应对

| 风险 | 概率 | 影响 | 应对 |
|------|------|------|------|
| 复杂排版 PDF 文本乱序 | 高 | AI 识别准确率下降 | 预处理 + 低温度 Prompt；后期引入 pdfjs 坐标排序 |
| 图片型 PDF 占比高 | 中 | OCR 慢且不准 | 开发阶段 Tesseract，生产切换云 OCR |
| AI API 不稳定 | 中 | 任务失败 | 重试 2 次 + 失败提示 + 手动 retry |
| 简历隐私泄露 | 低 | 合规风险 | 文件按用户隔离存储；AI 调用不传 userId；后期加密 |
| Token 成本超预期 | 低 | 运营成本 | 文本截断 8000 字符；选用 deepseek-chat 等低价模型 |

---

## 17. 总结

Phase 2 的核心链路为：

```
Multer 上传 → pdf-parse 提取文本 → (OCR 降级) → 预处理 → LLM + JSON Schema 结构化 → 校验入库 → 前端展示
```

**关键选型：**

| 环节 | 工具 |
|------|------|
| 文件上传 | Multer |
| 文本提取 | pdf-parse（主） |
| OCR 降级 | Tesseract.js（开发）/ 云 OCR（生产） |
| 结构化识别 | DeepSeek / GPT + JSON Mode + Ajv 校验 |
| 异步处理 | 进程内队列（开发）→ Bull + Redis（生产） |
| 前端展示 | Ant Design Upload + Steps + Descriptions + Timeline |

按本方案实施，预计 2 周可完成 PDF 上传、解析、结构化识别及结果展示的完整闭环。

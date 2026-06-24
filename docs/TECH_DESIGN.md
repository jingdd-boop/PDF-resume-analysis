# PDF 简历分析网站 — 技术方案

> 版本：v1.0  
> 日期：2026-06-22  
> 状态：设计阶段（不含代码实现）

---

## 1. 项目概述

### 1.1 项目背景

面向 HR、招聘专员及求职者的 **PDF 简历智能分析平台**。用户上传 PDF 格式简历，系统自动解析文本内容，结合 AI 能力进行结构化提取、能力评估与匹配分析，并以可视化方式呈现分析结果。

### 1.2 核心目标

| 目标 | 说明 |
|------|------|
| 简历解析 | 支持 PDF 文本提取与结构化字段识别 |
| 智能分析 | 技能标签、工作经验、教育背景、综合评分 |
| 结果管理 | 历史记录查询、对比、导出 |
| PC 端体验 | 面向桌面浏览器，布局宽屏、操作高效 |

### 1.3 技术栈选型

| 层级 | 技术 | 选型理由 |
|------|------|----------|
| 前端 | React 18 + TypeScript | 组件化、生态成熟、类型安全 |
| 前端构建 | Vite | 开发体验好、构建速度快 |
| 前端 UI | Ant Design / Arco Design | PC 端组件丰富，表格/表单/上传开箱即用 |
| 前端状态 | Zustand 或 Redux Toolkit | 轻量全局状态，管理用户会话与分析结果 |
| 前端路由 | React Router v6 | SPA 标准路由方案 |
| 后端 | Node.js + Express | 与前端同语言，中间件生态完善 |
| 数据库 | MySQL 8.x | 关系型存储，事务支持，运维成熟 |
| ORM | Sequelize 或 Knex | 模型映射、迁移管理 |
| 文件存储 | 本地磁盘 / 对象存储（OSS/S3） | 初期本地，后期可切换云存储 |
| PDF 解析 | pdf-parse / pdfjs-dist | 服务端文本提取 |
| AI 分析 | OpenAI API / 国内大模型 API | 简历结构化与智能点评 |
| 认证 | JWT + bcrypt | 无状态鉴权，前后端分离友好 |

---

## 2. 系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                      浏览器 (PC 端)                          │
│                   React SPA (Vite)                          │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS / REST API
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    Express API Server                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐   │
│  │  Auth    │ │  Upload  │ │ Analysis │ │   Report     │   │
│  │  Module  │ │  Module  │ │  Module  │ │   Module     │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────┘   │
└──────┬──────────────┬──────────────┬────────────────────────┘
       │              │              │
       ▼              ▼              ▼
   MySQL 8.x     文件存储        AI 大模型 API
   (业务数据)   (PDF 原件)     (结构化 & 分析)
```

### 2.2 部署架构（建议）

```
                    Nginx (反向代理 + 静态资源)
                           │
              ┌────────────┴────────────┐
              ▼                         ▼
        frontend/dist            Express :3000
        (静态文件)                    │
                                      ▼
                                 MySQL :3306
```

- 开发环境：前端 Vite Dev Server（:5173）+ 后端 Express（:3000），Vite 代理 `/api` 至后端
- 生产环境：Nginx 托管前端构建产物，反向代理 API 请求

---

## 3. 目录结构说明

```
longjing/
├── docs/                          # 项目文档
│   └── TECH_DESIGN.md             # 本技术方案
├── frontend/                      # React PC 端
│   ├── public/                    # 静态公共资源
│   └── src/
│       ├── api/                   # API 请求封装（axios 实例、接口定义）
│       ├── assets/                # 图片、字体等静态资源
│       │   └── styles/            # 全局样式、变量、主题
│       ├── components/            # 可复用组件
│       │   ├── common/            # 通用组件（Button、Modal 等二次封装）
│       │   ├── layout/            # 布局组件（Header、Sidebar、Footer）
│       │   └── resume/            # 简历相关业务组件
│       ├── hooks/                 # 自定义 Hooks
│       ├── pages/                 # 页面级组件（路由对应）
│       ├── router/                # 路由配置
│       ├── store/                 # 全局状态管理
│       └── utils/                 # 工具函数（格式化、校验等）
├── backend/                       # Express 后端
│   ├── src/
│   │   ├── config/                # 环境配置、数据库连接
│   │   ├── controllers/           # 控制器（处理 HTTP 请求）
│   │   ├── middleware/            # 中间件（鉴权、错误处理、上传）
│   │   ├── models/                # 数据模型（Sequelize Model）
│   │   ├── routes/                # 路由定义
│   │   ├── services/              # 业务逻辑层
│   │   └── utils/                 # 工具（PDF 解析、AI 调用封装）
│   └── uploads/                   # PDF 文件上传目录（开发环境）
│       └── resumes/
├── database/                      # 数据库相关
│   ├── migrations/                # 数据库迁移脚本
│   ├── seeds/                     # 种子数据
│   └── schemas/                   # 表结构 SQL 参考
├── scripts/                       # 运维/部署脚本
├── docker/                        # Docker 相关配置（可选）
└── README.md                      # 项目说明
```

---

## 4. 功能模块设计

### 4.1 用户模块

| 功能 | 描述 |
|------|------|
| 注册 / 登录 | 邮箱 + 密码，JWT 令牌鉴权 |
| 个人信息 | 查看与修改昵称、头像 |
| 权限控制 | 普通用户 / 管理员（后期扩展） |

### 4.2 简历上传模块

| 功能 | 描述 |
|------|------|
| PDF 上传 | 拖拽或点击上传，限制文件类型与大小（建议 ≤ 10MB） |
| 上传校验 | MIME 类型检测、页数限制、重复文件 MD5 去重 |
| 异步处理 | 上传成功后进入「解析队列」，前端轮询或 WebSocket 获取进度 |

### 4.3 简历解析模块

| 步骤 | 说明 |
|------|------|
| 文本提取 | 使用 pdf-parse 提取 PDF 纯文本 |
| 结构化 | 调用 AI API，将文本映射为标准 JSON 结构 |
| 字段识别 | 姓名、联系方式、教育经历、工作经历、技能、项目经验等 |

**结构化输出示例（Analysis Result Schema）：**

```json
{
  "basicInfo": {
    "name": "张三",
    "phone": "138****1234",
    "email": "zhangsan@example.com",
    "location": "北京"
  },
  "education": [
    {
      "school": "清华大学",
      "major": "计算机科学",
      "degree": "本科",
      "startDate": "2018-09",
      "endDate": "2022-06"
    }
  ],
  "workExperience": [
    {
      "company": "某科技公司",
      "position": "前端工程师",
      "startDate": "2022-07",
      "endDate": "至今",
      "description": "负责..."
    }
  ],
  "skills": ["React", "TypeScript", "Node.js"],
  "projects": [],
  "summary": "5年前端开发经验..."
}
```

### 4.4 智能分析模块

| 分析维度 | 输出内容 |
|----------|----------|
| 综合评分 | 0–100 分，附评分依据 |
| 技能图谱 | 技能标签云 + 熟练度评估 |
| 经验分析 | 工作年限、行业匹配、职级推断 |
| 优势 / 不足 | AI 生成的文字点评 |
| JD 匹配（可选） | 用户输入岗位描述，计算匹配度 |

### 4.5 报告与历史模块

| 功能 | 描述 |
|------|------|
| 分析详情页 | 结构化展示 + 可视化图表 |
| 历史列表 | 分页、搜索、按时间/评分排序 |
| 报告导出 | 导出 PDF / Word 分析报告（后期） |
| 删除记录 | 软删除，保留审计日志 |

---

## 5. 数据库设计

### 5.1 ER 关系概览

```
users ──< resumes ──< analysis_tasks ──< analysis_results
  │                                      │
  └──────────────────────────────────────┘
              (user_id 关联)
```

### 5.2 核心表结构

#### users — 用户表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK AUTO_INCREMENT | 主键 |
| email | VARCHAR(255) UNIQUE | 登录邮箱 |
| password_hash | VARCHAR(255) | bcrypt 加密密码 |
| nickname | VARCHAR(100) | 昵称 |
| avatar_url | VARCHAR(500) | 头像地址 |
| role | ENUM('user','admin') | 角色，默认 user |
| status | TINYINT | 0=禁用 1=正常 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

#### resumes — 简历文件表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 主键 |
| user_id | BIGINT FK | 所属用户 |
| original_filename | VARCHAR(255) | 原始文件名 |
| stored_filename | VARCHAR(255) | 存储文件名（UUID） |
| file_path | VARCHAR(500) | 存储路径 |
| file_size | INT | 文件大小（字节） |
| file_hash | VARCHAR(64) | MD5 哈希（去重用） |
| page_count | INT | PDF 页数 |
| status | ENUM | pending / parsing / parsed / failed |
| created_at | DATETIME | 上传时间 |

#### analysis_tasks — 分析任务表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 主键 |
| resume_id | BIGINT FK | 关联简历 |
| user_id | BIGINT FK | 关联用户 |
| task_type | ENUM | basic / full / jd_match |
| jd_content | TEXT NULL | 岗位描述（JD 匹配时使用） |
| status | ENUM | queued / processing / completed / failed |
| error_message | TEXT NULL | 失败原因 |
| started_at | DATETIME NULL | 开始处理时间 |
| completed_at | DATETIME NULL | 完成时间 |
| created_at | DATETIME | 创建时间 |

#### analysis_results — 分析结果表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 主键 |
| task_id | BIGINT FK UNIQUE | 关联任务（一对一） |
| parsed_data | JSON | 结构化简历数据 |
| score | DECIMAL(5,2) | 综合评分 |
| skill_tags | JSON | 技能标签数组 |
| strengths | TEXT | 优势分析 |
| weaknesses | TEXT | 不足分析 |
| ai_summary | TEXT | AI 综合点评 |
| jd_match_score | DECIMAL(5,2) NULL | JD 匹配分数 |
| jd_match_detail | JSON NULL | JD 匹配详情 |
| created_at | DATETIME | 创建时间 |

#### operation_logs — 操作日志表（可选）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT PK | 主键 |
| user_id | BIGINT | 操作用户 |
| action | VARCHAR(50) | 操作类型 |
| target_type | VARCHAR(50) | 目标实体 |
| target_id | BIGINT | 目标 ID |
| ip_address | VARCHAR(45) | 客户端 IP |
| created_at | DATETIME | 操作时间 |

---

## 6. API 接口设计

> 基础路径：`/api/v1`  
> 认证方式：`Authorization: Bearer <token>`

### 6.1 认证接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /auth/register | 用户注册 |
| POST | /auth/login | 用户登录 |
| POST | /auth/logout | 退出登录（可选，前端清除 token） |
| GET | /auth/profile | 获取当前用户信息 |
| PUT | /auth/profile | 更新用户信息 |

### 6.2 简历接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /resumes/upload | 上传 PDF 简历（multipart/form-data） |
| GET | /resumes | 简历列表（分页） |
| GET | /resumes/:id | 简历详情 |
| DELETE | /resumes/:id | 删除简历 |

### 6.3 分析接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /analysis | 创建分析任务 |
| GET | /analysis/:taskId | 查询任务状态与结果 |
| GET | /analysis | 分析历史列表 |
| POST | /analysis/:taskId/retry | 失败任务重试 |
| POST | /analysis/jd-match | 带 JD 的匹配分析 |

### 6.4 统一响应格式

```json
// 成功
{
  "code": 0,
  "message": "success",
  "data": { }
}

// 失败
{
  "code": 40001,
  "message": "文件格式不支持，请上传 PDF 文件",
  "data": null
}
```

### 6.5 错误码规划

| 错误码 | 含义 |
|--------|------|
| 0 | 成功 |
| 40001 | 参数校验失败 |
| 40101 | 未登录或 Token 过期 |
| 40301 | 无权限 |
| 40401 | 资源不存在 |
| 50001 | 服务器内部错误 |
| 50002 | PDF 解析失败 |
| 50003 | AI 服务调用失败 |

---

## 7. 前端页面设计

### 7.1 页面清单

| 路由 | 页面 | 说明 |
|------|------|------|
| /login | 登录页 | 邮箱 + 密码 |
| /register | 注册页 | 新用户注册 |
| / | 首页 / Dashboard | 数据概览、快捷上传入口 |
| /upload | 上传页 | 拖拽上传 PDF，展示上传进度 |
| /analysis/:id | 分析详情页 | 结构化结果 + 评分 + 图表 |
| /history | 历史记录 | 表格列表，支持搜索筛选 |
| /profile | 个人中心 | 用户信息管理 |
| /settings | 设置页（可选） | 偏好设置 |

### 7.2 布局结构

```
┌──────────────────────────────────────────────────┐
│  Logo          导航菜单              用户头像 ▼  │  ← Header
├──────────┬───────────────────────────────────────┤
│          │                                       │
│  侧边栏   │           主内容区域                    │
│  - 首页   │                                       │
│  - 上传   │                                       │
│  - 历史   │                                       │
│          │                                       │
├──────────┴───────────────────────────────────────┤
│                    Footer                          │
└──────────────────────────────────────────────────┘
```

### 7.3 关键 UI 组件

| 组件 | 用途 |
|------|------|
| PdfUploader | 拖拽上传区，进度条，文件预览 |
| AnalysisProgress | 分析进度步骤条（上传→解析→分析→完成） |
| ResumeCard | 简历摘要卡片（姓名、评分、时间） |
| SkillTagCloud | 技能标签云可视化 |
| ScoreGauge | 综合评分仪表盘 |
| ExperienceTimeline | 工作/教育经历时间线 |
| AnalysisReport | 完整分析报告展示 |

---

## 8. 核心业务流程

### 8.1 简历分析主流程

```
用户上传 PDF
    │
    ▼
后端接收文件 → 校验 → 存储 → 创建 resume 记录 (status: pending)
    │
    ▼
创建 analysis_task (status: queued)
    │
    ▼
异步任务开始 (status: processing)
    ├── PDF 文本提取 (pdf-parse)
    ├── AI 结构化解析 → 写入 parsed_data
    ├── AI 综合分析 → 写入 score / strengths / weaknesses
    └── 任务完成 (status: completed)
    │
    ▼
前端轮询 / WebSocket 通知 → 跳转分析详情页
```

### 8.2 时序图

```
Frontend          Express API         MySQL          AI Service
   │                  │                 │                │
   │── POST upload ──>│                 │                │
   │                  │── save file ───>│                │
   │                  │── insert resume>│                │
   │<── taskId ───────│                  │                │
   │                  │                 │                │
   │                  │── parse PDF ────┼───────────────>│
   │                  │<── structured ────┼────────────────│
   │                  │── save result ──>│                │
   │                  │                 │                │
   │── GET status ───>│                 │                │
   │<── completed ────│                 │                │
   │                  │                 │                │
   │── GET result ───>│── query ───────>│                │
   │<── report data ──│                 │                │
```

---

## 9. 非功能性需求

### 9.1 性能

| 指标 | 目标 |
|------|------|
| 页面首屏加载 | < 2s（生产环境 gzip） |
| API 响应（非 AI） | < 200ms |
| PDF 解析 | < 5s（10 页以内） |
| AI 分析 | < 30s（依赖模型 API） |
| 并发上传 | 支持 50+ 并发（队列削峰） |

### 9.2 安全

- 密码 bcrypt 加盐哈希存储
- JWT 过期时间建议 2h，支持 Refresh Token
- 文件上传白名单校验（仅 application/pdf）
- 文件名消毒，防止路径穿越
- API 限流（express-rate-limit）
- SQL 注入防护（ORM 参数化查询）
- XSS 防护（前端输出转义）
- CORS 白名单配置
- 敏感配置通过环境变量注入（.env）

### 9.3 可靠性

- 分析任务失败自动重试（最多 3 次）
- 数据库定期备份
- 上传文件与数据库记录一致性保障
- 全局错误捕获中间件 + 结构化日志

---

## 10. 开发计划（建议）

### Phase 1 — 基础框架（1 周）

- [ ] 初始化 frontend（Vite + React + TS）与 backend（Express）项目
- [ ] MySQL 数据库建表与 ORM 配置
- [ ] 用户注册 / 登录 / JWT 鉴权
- [ ] 前端基础布局与路由

### Phase 2 — 核心功能（2 周）

- [ ] PDF 上传与存储
- [ ] PDF 文本提取
- [ ] AI 结构化解析接入
- [ ] 分析结果展示页
- [ ] 历史记录列表

### Phase 3 — 增强功能（1 周）

- [ ] 综合评分与可视化图表
- [ ] JD 匹配分析
- [ ] 分析进度实时反馈
- [ ] 错误处理与重试机制

### Phase 4 — 优化与部署（1 周）

- [ ] 性能优化（懒加载、缓存）
- [ ] Docker 容器化
- [ ] Nginx 部署配置
- [ ] 日志与监控

---

## 11. 环境变量规划

### backend/.env

```env
# 服务
PORT=3000
NODE_ENV=development

# 数据库
DB_HOST=localhost
DB_PORT=3306
DB_NAME=resume_analyzer
DB_USER=root
DB_PASSWORD=

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=2h

# 文件上传
UPLOAD_DIR=./uploads/resumes
MAX_FILE_SIZE=10485760

# AI 服务
AI_API_KEY=
AI_API_BASE_URL=
AI_MODEL=gpt-4o
```

### frontend/.env

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_APP_TITLE=简历智能分析平台
```

---

## 12. 风险与应对

| 风险 | 影响 | 应对策略 |
|------|------|----------|
| PDF 格式复杂（图片型 PDF） | 文本提取失败 | 接入 OCR（Tesseract / 云 OCR）作为降级方案 |
| AI API 不稳定或限流 | 分析超时 | 任务队列 + 重试 + 多模型降级 |
| 大文件上传 | 服务器压力 | 文件大小限制 + 分片上传（后期） |
| 隐私合规 | 简历含敏感信息 | 数据加密存储、用户数据删除权、隐私政策 |
| 并发分析高峰 | 响应变慢 | 消息队列（Bull + Redis）异步处理 |

---

## 13. 后续扩展方向

- 多简历对比分析
- 批量上传与批量分析
- 团队协作（HR 多人共享）
- 报告 PDF / Word 导出
- 接入招聘系统 API
- 移动端 H5 适配
- 多语言支持（中/英简历）

---

## 14. 总结

本方案采用 **React + Express + MySQL** 经典前后端分离架构，通过 AI 大模型实现 PDF 简历的智能解析与分析。项目按模块化目录组织，便于团队并行开发。建议按四个阶段迭代交付，优先完成用户体系与核心分析链路，再逐步增强可视化与部署能力。

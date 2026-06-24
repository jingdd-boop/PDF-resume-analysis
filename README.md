# 简历智能分析平台（Longjing）

基于 React + Express + MySQL 的 PDF 简历智能分析网站。

## 技术栈

- **前端**：React 18 + TypeScript + Vite + Ant Design + Zustand
- **后端**：Node.js + Express + Sequelize
- **数据库**：MySQL 8.x

## 快速开始

### 1. 准备数据库

```bash
mysql -u root -p < database/schemas/001_users.sql
```

### 2. 启动后端

```bash
cd backend
cp .env.example .env   # 修改数据库连接信息
npm install
npm run dev            # http://localhost:3000
```

### 3. 启动前端

```bash
cd frontend
cp .env.example .env
npm install
npm run dev            # http://localhost:5173
```

## 当前进度

### Phase 1 ✅
- [x] 项目初始化（前后端脚手架）
- [x] 用户注册 / 登录 / JWT 鉴权
- [x] 个人资料查看与更新
- [x] PC 端基础布局（侧边栏 + 顶栏）

### Phase 2 ✅
- [x] PDF 上传与存储（Multer）
- [x] PDF 文本提取（pdf-parse v2）
- [x] AI 结构化解析（DeepSeek/OpenAI，未配置 API Key 时规则降级）
- [x] 异步解析任务 + 轮询进度
- [x] 分析详情页 + 历史记录列表

## API 接口

### 认证
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/auth/register | 注册 |
| POST | /api/v1/auth/login | 登录 |
| GET | /api/v1/auth/profile | 获取个人信息 |

### 简历与分析
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/resumes/upload | 上传 PDF |
| GET | /api/v1/resumes | 简历列表 |
| GET | /api/v1/resumes/stats | 统计数据 |
| DELETE | /api/v1/resumes/:id | 删除简历 |
| GET | /api/v1/analysis/:taskId | 查询解析任务 |
| GET | /api/v1/analysis | 分析历史 |
| POST | /api/v1/analysis/:taskId/retry | 失败重试 |

## 文档

- 总体技术方案：[docs/TECH_DESIGN.md](./docs/TECH_DESIGN.md)
- **Phase 2 详细方案（PDF 上传与解析）**：[docs/PHASE2_PDF_PARSING.md](./docs/PHASE2_PDF_PARSING.md)

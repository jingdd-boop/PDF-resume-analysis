require('dotenv').config();

const express = require('express');
const cors = require('cors');
const config = require('./config');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { sequelize } = require('./models');

const app = express();

app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/v1', routes);

app.use((_req, res) => {
  res.status(404).json({ code: 40401, message: '接口不存在', data: null });
});

app.use(errorHandler);

const start = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connected.');

    await sequelize.sync();
    console.log('Database synced.');

    app.listen(config.port, () => {
      console.log(`Server running at http://localhost:${config.port}`);
      if (!config.ai.apiKey) {
        console.warn('[WARN] 未配置 AI_API_KEY，简历解析将使用规则降级模式，无法提取完整经历/教育信息');
        console.warn('[WARN] 请在 backend/.env 中设置 AI_API_KEY 后重启服务');
      } else {
        console.log(`[AI] 已启用 ${config.ai.model} (${config.ai.baseURL})`);
      }
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

start();

module.exports = app;

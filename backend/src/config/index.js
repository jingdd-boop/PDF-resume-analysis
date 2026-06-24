require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  },
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  upload: {
    dir: process.env.UPLOAD_DIR || './uploads/resumes',
    maxFileSize: Number(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024,
    maxPageCount: Number(process.env.MAX_PAGE_COUNT) || 10,
  },
  ai: {
    apiKey: process.env.AI_API_KEY || '',
    baseURL: process.env.AI_API_BASE_URL || 'https://api.deepseek.com',
    model: process.env.AI_MODEL || 'deepseek-chat',
  },
};

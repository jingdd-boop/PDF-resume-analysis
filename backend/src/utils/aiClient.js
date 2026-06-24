const OpenAI = require('openai');
const config = require('../config');

function getAiClient() {
  if (!config.ai.apiKey) return null;

  return new OpenAI({
    apiKey: config.ai.apiKey,
    baseURL: config.ai.baseURL,
  });
}

function ensureAiConfigured() {
  if (!config.ai.apiKey) {
    const error = new Error('岗位匹配分析需要配置 AI_API_KEY，请在 backend/.env 中设置后重启服务');
    error.code = 50003;
    throw error;
  }
}

module.exports = { getAiClient, ensureAiConfigured };

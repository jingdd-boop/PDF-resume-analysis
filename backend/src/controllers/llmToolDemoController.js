const llmToolDemoService = require('../services/llmToolDemoService');
const { success, fail } = require('../utils/response');

const handleServiceError = (res, error) => {
  const code = error.code || 50001;
  const statusCode = code === 50003 || code === 50004 ? 500 : 500;
  return fail(res, code, error.message, statusCode);
};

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

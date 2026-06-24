const suggestionFeedbackService = require('../services/suggestionFeedbackService');
const { success, fail } = require('../utils/response');

const handleServiceError = (res, error) => {
  const code = error.code || 50001;
  const statusCode =
    code === 40401 ? 404 : code === 40001 ? 400 : code === 50003 ? 500 : 500;
  return fail(res, code, error.message, statusCode);
};

exports.listFeedbacks = async (req, res, next) => {
  try {
    const feedbacks = await suggestionFeedbackService.listFeedbacks(
      req.params.matchId,
      req.params.taskId,
      req.user.id
    );
    return success(res, feedbacks);
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.upsertFeedback = async (req, res, next) => {
  try {
    const result = await suggestionFeedbackService.upsertFeedback(
      req.params.matchId,
      req.params.taskId,
      req.user.id,
      req.body
    );
    return success(res, result, '反馈已保存');
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.regenerateSuggestion = async (req, res, next) => {
  try {
    const result = await suggestionFeedbackService.regenerateSuggestion(
      req.params.matchId,
      req.params.taskId,
      req.user.id,
      req.body
    );
    return success(res, result, '建议已重新生成');
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

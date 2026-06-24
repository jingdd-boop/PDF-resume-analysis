const analysisService = require('../services/analysisService');
const { success, fail } = require('../utils/response');

const handleServiceError = (res, error) => {
  const code = error.code || 50001;
  const statusCode = code === 40401 ? 404 : code === 40001 ? 400 : 500;
  return fail(res, code, error.message, statusCode);
};

exports.detail = async (req, res, next) => {
  try {
    const result = await analysisService.getTaskDetail(req.params.taskId, req.user.id);
    return success(res, result);
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.list = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 10;
    const { status } = req.query;

    const result = await analysisService.listAnalysisHistory(req.user.id, {
      page,
      pageSize,
      status,
    });
    return success(res, result);
  } catch (error) {
    next(error);
  }
};

exports.retry = async (req, res, next) => {
  try {
    const task = await analysisService.retryTask(req.params.taskId, req.user.id);
    return success(res, { taskId: task.id, status: task.status }, '已重新加入解析队列');
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

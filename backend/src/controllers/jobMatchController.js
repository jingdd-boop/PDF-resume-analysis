const jobMatchService = require('../services/jobMatchService');
const { success, fail } = require('../utils/response');

const handleServiceError = (res, error) => {
  const code = error.code || 50001;
  const statusCode =
    code === 40401 ? 404 : code === 40001 ? 400 : code === 50003 ? 500 : 500;
  return fail(res, code, error.message, statusCode);
};

exports.createJobMatches = async (req, res, next) => {
  try {
    const { jobs } = req.body;
    const results = await jobMatchService.createJobMatches(
      req.params.taskId,
      req.user.id,
      jobs
    );
    return success(res, results, '岗位匹配分析完成');
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.listJobMatches = async (req, res, next) => {
  try {
    const results = await jobMatchService.listJobMatches(
      req.params.taskId,
      req.user.id
    );
    return success(res, results);
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.deleteJobMatch = async (req, res, next) => {
  try {
    await jobMatchService.deleteJobMatch(
      req.params.taskId,
      req.params.matchId,
      req.user.id
    );
    return success(res, null, '删除成功');
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

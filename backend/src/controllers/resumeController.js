const resumeService = require('../services/resumeService');
const { success, fail } = require('../utils/response');

const handleServiceError = (res, error) => {
  const code = error.code || 50001;
  const statusCode =
    code === 40401 ? 404 : code === 40009 ? 409 : code === 50002 || code === 50003 ? 500 : code === 40001 ? 400 : 500;
  return fail(res, code, error.message, statusCode);
};

exports.upload = async (req, res, next) => {
  try {
    if (!req.file) {
      return fail(res, 40001, '请上传 PDF 文件', 400);
    }

    const result = await resumeService.uploadResume(req.user.id, req.file);
    return success(res, result, '上传成功，正在解析');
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

    const result = await resumeService.listResumes(req.user.id, { page, pageSize, status });
    return success(res, result);
  } catch (error) {
    next(error);
  }
};

exports.detail = async (req, res, next) => {
  try {
    const result = await resumeService.getResumeDetail(req.params.id, req.user.id);
    return success(res, result);
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await resumeService.deleteResume(req.params.id, req.user.id);
    return success(res, null, '删除成功');
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.stats = async (req, res, next) => {
  try {
    const result = await resumeService.getStats(req.user.id);
    return success(res, result);
  } catch (error) {
    next(error);
  }
};

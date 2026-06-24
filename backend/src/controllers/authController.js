const authService = require('../services/authService');
const { success, fail } = require('../utils/response');

const handleServiceError = (res, error) => {
  const code = error.code || 50001;
  const statusCode = code === 40301 ? 403 : code === 40401 ? 404 : code === 40001 ? 400 : 500;
  return fail(res, code, error.message, statusCode);
};

exports.register = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    return success(res, result, '注册成功');
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    return success(res, result, '登录成功');
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const profile = await authService.getProfile(req.user.id);
    return success(res, profile);
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const profile = await authService.updateProfile(req.user.id, req.body);
    return success(res, profile, '更新成功');
  } catch (error) {
    if (error.code) return handleServiceError(res, error);
    next(error);
  }
};

exports.logout = async (_req, res) => {
  return success(res, null, '退出成功');
};

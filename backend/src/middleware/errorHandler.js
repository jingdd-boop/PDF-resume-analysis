const { fail } = require('../utils/response');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error('[Error]', err);

  if (err.code === 'LIMIT_FILE_SIZE') {
    return fail(res, 40001, '文件大小不能超过 10MB', 400);
  }

  if (err.message === '仅支持 PDF 文件') {
    return fail(res, 40001, err.message, 400);
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    return fail(res, 40001, '该邮箱已被注册', 400);
  }

  if (err.name === 'SequelizeValidationError') {
    const message = err.errors?.[0]?.message || '数据校验失败';
    return fail(res, 40001, message, 400);
  }

  return fail(res, 50001, err.message || '服务器内部错误', 500);
};

module.exports = errorHandler;

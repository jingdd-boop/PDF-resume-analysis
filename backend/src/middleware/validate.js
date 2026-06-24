const { validationResult } = require('express-validator');
const { fail } = require('../utils/response');

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const message = errors.array()[0]?.msg || '参数校验失败';
    return fail(res, 40001, message, 400);
  }

  next();
};

module.exports = validate;

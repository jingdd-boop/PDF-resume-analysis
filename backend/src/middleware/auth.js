const { verifyToken } = require('../utils/jwt');
const { fail } = require('../utils/response');
const { User } = require('../models');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return fail(res, 40101, '未登录或 Token 无效', 401);
    }

    const token = authHeader.slice(7);
    const decoded = verifyToken(token);

    const user = await User.findByPk(decoded.userId);

    if (!user || user.status !== 1) {
      return fail(res, 40101, '用户不存在或已被禁用', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return fail(res, 40101, 'Token 已过期，请重新登录', 401);
    }
    return fail(res, 40101, '未登录或 Token 无效', 401);
  }
};

module.exports = authMiddleware;

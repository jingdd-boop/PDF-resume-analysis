const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { signToken } = require('../utils/jwt');

const SALT_ROUNDS = 10;

const register = async ({ email, password, nickname }) => {
  const existing = await User.scope('withPassword').findOne({ where: { email } });

  if (existing) {
    const error = new Error('该邮箱已被注册');
    error.code = 40001;
    throw error;
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await User.create({
    email,
    password_hash,
    nickname: nickname || email.split('@')[0],
  });

  const token = signToken({ userId: user.id, email: user.email });

  return { user: user.toSafeJSON(), token };
};

const login = async ({ email, password }) => {
  const user = await User.scope('withPassword').findOne({ where: { email } });

  if (!user) {
    const error = new Error('邮箱或密码错误');
    error.code = 40001;
    throw error;
  }

  if (user.status !== 1) {
    const error = new Error('账号已被禁用');
    error.code = 40301;
    throw error;
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);

  if (!isMatch) {
    const error = new Error('邮箱或密码错误');
    error.code = 40001;
    throw error;
  }

  const token = signToken({ userId: user.id, email: user.email });

  return { user: user.toSafeJSON(), token };
};

const getProfile = async (userId) => {
  const user = await User.findByPk(userId);

  if (!user) {
    const error = new Error('用户不存在');
    error.code = 40401;
    throw error;
  }

  return user.toSafeJSON();
};

const updateProfile = async (userId, { nickname, avatar_url }) => {
  const user = await User.findByPk(userId);

  if (!user) {
    const error = new Error('用户不存在');
    error.code = 40401;
    throw error;
  }

  if (nickname !== undefined) user.nickname = nickname;
  if (avatar_url !== undefined) user.avatar_url = avatar_url;

  await user.save();

  return user.toSafeJSON();
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
};

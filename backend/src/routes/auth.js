const { Router } = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = Router();

router.post(
  '/register',
  [
    body('email').isEmail().withMessage('请输入有效的邮箱地址'),
    body('password').isLength({ min: 6 }).withMessage('密码至少 6 位'),
    body('nickname').optional().isLength({ max: 100 }).withMessage('昵称最多 100 个字符'),
  ],
  validate,
  authController.register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('请输入有效的邮箱地址'),
    body('password').notEmpty().withMessage('请输入密码'),
  ],
  validate,
  authController.login
);

router.post('/logout', authMiddleware, authController.logout);

router.get('/profile', authMiddleware, authController.getProfile);

router.put(
  '/profile',
  authMiddleware,
  [
    body('nickname').optional().isLength({ max: 100 }).withMessage('昵称最多 100 个字符'),
    body('avatar_url').optional({ checkFalsy: true }).isURL().withMessage('头像地址格式不正确'),
  ],
  validate,
  authController.updateProfile
);

module.exports = router;

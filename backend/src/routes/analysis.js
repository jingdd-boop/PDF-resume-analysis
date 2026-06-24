const { Router } = require('express');
const { body } = require('express-validator');
const analysisController = require('../controllers/analysisController');
const jobMatchController = require('../controllers/jobMatchController');
const suggestionFeedbackController = require('../controllers/suggestionFeedbackController');
const authMiddleware = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = Router();

router.use(authMiddleware);

router.get('/', analysisController.list);

router.post(
  '/:taskId/jd-match',
  [
    body('jobs').isArray({ min: 1, max: 5 }).withMessage('请提供 1-5 个岗位'),
    body('jobs.*.jobTitle').trim().notEmpty().withMessage('岗位名称不能为空'),
    body('jobs.*.jobDescription').trim().isLength({ min: 20 }).withMessage('岗位描述至少 20 字'),
  ],
  validate,
  jobMatchController.createJobMatches
);

router.get('/:taskId/jd-matches', jobMatchController.listJobMatches);
router.delete('/:taskId/jd-matches/:matchId', jobMatchController.deleteJobMatch);

router.get(
  '/:taskId/jd-matches/:matchId/feedbacks',
  suggestionFeedbackController.listFeedbacks
);

router.post(
  '/:taskId/jd-matches/:matchId/feedbacks',
  [
    body('suggestionType')
      .isIn(['improvement', 'resume_suggestion'])
      .withMessage('无效的建议类型'),
    body('targetIndex').isInt({ min: 0 }).withMessage('无效的建议索引'),
    body('acceptance').isIn(['accepted', 'rejected']).withMessage('请选择是否接受'),
  ],
  validate,
  suggestionFeedbackController.upsertFeedback
);

router.post(
  '/:taskId/jd-matches/:matchId/suggestions/regenerate',
  [
    body('suggestionType')
      .isIn(['improvement', 'resume_suggestion'])
      .withMessage('无效的建议类型'),
    body('targetIndex').isInt({ min: 0 }).withMessage('无效的建议索引'),
    body('userComment').optional().isString().isLength({ max: 500 }).withMessage('补充说明不超过 500 字'),
  ],
  validate,
  suggestionFeedbackController.regenerateSuggestion
);

router.get('/:taskId', analysisController.detail);
router.post('/:taskId/retry', analysisController.retry);

module.exports = router;

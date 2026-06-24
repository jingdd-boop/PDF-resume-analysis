const { Router } = require('express');
const authRoutes = require('./auth');
const resumeRoutes = require('./resumes');
const analysisRoutes = require('./analysis');
const llmDemoRoutes = require('./llmDemo');

const router = Router();

router.use('/auth', authRoutes);
router.use('/resumes', resumeRoutes);
router.use('/analysis', analysisRoutes);
router.use('/llm-demo', llmDemoRoutes);

router.get('/health', (_req, res) => {
  res.json({ code: 0, message: 'ok', data: { status: 'healthy' } });
});

module.exports = router;

const { Router } = require('express');
const llmToolDemoController = require('../controllers/llmToolDemoController');
const authMiddleware = require('../middleware/auth');

const router = Router();

router.use(authMiddleware);

router.get('/tools', llmToolDemoController.tools);
router.post('/chat', llmToolDemoController.chat);

module.exports = router;

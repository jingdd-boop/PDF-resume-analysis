const { Router } = require('express');
const resumeController = require('../controllers/resumeController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = Router();

router.use(authMiddleware);

router.get('/stats', resumeController.stats);
router.post('/upload', upload.single('file'), resumeController.upload);
router.get('/', resumeController.list);
router.get('/:id', resumeController.detail);
router.delete('/:id', resumeController.remove);

module.exports = router;

const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const config = require('../config');
const { ensureUploadDir } = require('../services/resumeService');

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    try {
      const dir = ensureUploadDir(req.user.id);
      cb(null, dir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.pdf';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxFileSize },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('仅支持 PDF 文件'));
    }
  },
});

module.exports = upload;

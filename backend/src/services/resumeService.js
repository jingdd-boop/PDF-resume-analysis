const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const config = require('../config');
const { Resume, AnalysisTask, AnalysisResult } = require('../models');
const { computeFileHash } = require('../utils/fileHash');
const { extractText } = require('./pdfExtractor');
const { enqueueTask, deleteResumeFile } = require('./analysisWorker');

async function uploadResume(userId, file) {
  const fileHash = computeFileHash(file.path);

  const duplicate = await Resume.findOne({
    where: { user_id: userId, file_hash: fileHash },
  });

  if (duplicate) {
    fs.unlinkSync(file.path);
    const error = new Error('该文件已上传过');
    error.code = 40009;
    throw error;
  }

  let pageCount = 0;
  try {
    const extracted = await extractText(file.path);
    pageCount = extracted.pageCount;

    if (pageCount > config.upload.maxPageCount) {
      fs.unlinkSync(file.path);
      const error = new Error(`简历页数不能超过 ${config.upload.maxPageCount} 页`);
      error.code = 40001;
      throw error;
    }
  } catch (error) {
    if (error.code) throw error;
    fs.unlinkSync(file.path);
    const parseError = new Error('PDF 文件解析失败，请确认文件未损坏');
    parseError.code = 50002;
    throw parseError;
  }

  const resume = await Resume.create({
    user_id: userId,
    original_filename: file.originalname,
    stored_filename: file.filename,
    file_path: file.path,
    file_size: file.size,
    file_hash: fileHash,
    page_count: pageCount,
    status: 'pending',
  });

  const task = await AnalysisTask.create({
    resume_id: resume.id,
    user_id: userId,
    task_type: 'parse',
    status: 'queued',
  });

  enqueueTask(task.id);

  return {
    resumeId: resume.id,
    taskId: task.id,
    filename: resume.original_filename,
    pageCount: resume.page_count,
  };
}

async function listResumes(userId, { page = 1, pageSize = 10, status } = {}) {
  const where = { user_id: userId };
  if (status) where.status = status;

  const offset = (page - 1) * pageSize;

  const { count, rows } = await Resume.findAndCountAll({
    where,
    order: [['created_at', 'DESC']],
    limit: pageSize,
    offset,
    include: [
      {
        model: AnalysisTask,
        as: 'tasks',
        separate: true,
        limit: 1,
        order: [['created_at', 'DESC']],
        include: [{ model: AnalysisResult, as: 'result' }],
      },
    ],
  });

  return {
    total: count,
    page,
    pageSize,
    list: rows.map(formatResumeItem),
  };
}

async function getResumeDetail(resumeId, userId) {
  const resume = await Resume.findOne({
    where: { id: resumeId, user_id: userId },
    include: [
      {
        model: AnalysisTask,
        as: 'tasks',
        separate: true,
        order: [['created_at', 'DESC']],
        include: [{ model: AnalysisResult, as: 'result' }],
      },
    ],
  });

  if (!resume) {
    const error = new Error('简历不存在');
    error.code = 40401;
    throw error;
  }

  return formatResumeItem(resume);
}

async function deleteResume(resumeId, userId) {
  const resume = await Resume.findOne({
    where: { id: resumeId, user_id: userId },
  });

  if (!resume) {
    const error = new Error('简历不存在');
    error.code = 40401;
    throw error;
  }

  deleteResumeFile(resume.file_path);
  await resume.destroy();

  return true;
}

async function getStats(userId) {
  const totalResumes = await Resume.count({ where: { user_id: userId } });
  const parsedResumes = await Resume.count({
    where: { user_id: userId, status: 'parsed' },
  });

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const monthlyUploads = await Resume.count({
    where: {
      user_id: userId,
      created_at: { [Op.gte]: startOfMonth },
    },
  });

  return {
    totalResumes,
    parsedResumes,
    monthlyUploads,
  };
}

function formatResumeItem(resume) {
  const latestTask = resume.tasks?.[0];

  return {
    id: resume.id,
    originalFilename: resume.original_filename,
    fileSize: resume.file_size,
    pageCount: resume.page_count,
    status: resume.status,
    createdAt: resume.created_at,
    latestTask: latestTask
      ? {
          id: latestTask.id,
          status: latestTask.status,
          errorMessage: latestTask.error_message,
          completedAt: latestTask.completed_at,
          parsedData: latestTask.result?.parsed_data || null,
        }
      : null,
  };
}

function ensureUploadDir(userId) {
  const dir = path.join(config.upload.dir, String(userId));
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

module.exports = {
  uploadResume,
  listResumes,
  getResumeDetail,
  deleteResume,
  getStats,
  ensureUploadDir,
};

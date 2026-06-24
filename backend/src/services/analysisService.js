const { Op } = require('sequelize');
const { AnalysisTask, AnalysisResult, Resume } = require('../models');
const { retryTask } = require('./analysisWorker');

async function getTaskDetail(taskId, userId) {
  const task = await AnalysisTask.findOne({
    where: { id: taskId, user_id: userId },
    include: [
      { model: Resume, as: 'resume' },
      { model: AnalysisResult, as: 'result' },
    ],
  });

  if (!task) {
    const error = new Error('分析任务不存在');
    error.code = 40401;
    throw error;
  }

  return formatTaskDetail(task);
}

async function listAnalysisHistory(userId, { page = 1, pageSize = 10, status } = {}) {
  const where = { user_id: userId };
  if (status) where.status = status;

  const offset = (page - 1) * pageSize;

  const { count, rows } = await AnalysisTask.findAndCountAll({
    where,
    order: [['created_at', 'DESC']],
    limit: pageSize,
    offset,
    include: [
      { model: Resume, as: 'resume' },
      { model: AnalysisResult, as: 'result' },
    ],
  });

  return {
    total: count,
    page,
    pageSize,
    list: rows.map(formatTaskDetail),
  };
}

function formatTaskDetail(task) {
  return {
    taskId: task.id,
    resumeId: task.resume_id,
    status: task.status,
    taskType: task.task_type,
    errorMessage: task.error_message,
    retryCount: task.retry_count,
    filename: task.resume?.original_filename || null,
    pageCount: task.resume?.page_count || 0,
    resumeStatus: task.resume?.status || null,
    parsedData: task.result?.parsed_data || null,
    extractMethod: task.result?.extract_method || null,
    aiModel: task.result?.ai_model || null,
    createdAt: task.created_at,
    startedAt: task.started_at,
    completedAt: task.completed_at,
  };
}

module.exports = {
  getTaskDetail,
  listAnalysisHistory,
  retryTask,
};

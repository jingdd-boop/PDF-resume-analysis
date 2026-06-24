const { AnalysisTask, AnalysisResult, Resume, JobMatch } = require('../models');
const { analyzeJobMatch } = require('./jdMatchService');
const { listFeedbacksByMatchIds } = require('./suggestionFeedbackService');

async function getParseTaskWithResume(taskId, userId) {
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

  if (task.status !== 'completed' || !task.result?.parsed_data) {
    const error = new Error('请等待简历解析完成后再进行岗位匹配分析');
    error.code = 40001;
    throw error;
  }

  return task;
}

async function createJobMatches(taskId, userId, jobs) {
  if (!Array.isArray(jobs) || jobs.length === 0) {
    const error = new Error('请至少添加一个岗位');
    error.code = 40001;
    throw error;
  }

  if (jobs.length > 5) {
    const error = new Error('单次最多分析 5 个岗位');
    error.code = 40001;
    throw error;
  }

  const task = await getParseTaskWithResume(taskId, userId);
  const parsedData = task.result.parsed_data;
  const rawText = task.resume?.raw_text || '';

  const results = [];

  for (const job of jobs) {
    const jobTitle = job.jobTitle?.trim();
    const jobDescription = job.jobDescription?.trim();

    if (!jobTitle || !jobDescription) {
      const error = new Error('岗位名称和岗位描述不能为空');
      error.code = 40001;
      throw error;
    }

    if (jobDescription.length < 20) {
      const error = new Error(`岗位「${jobTitle}」描述过短，请至少 20 字`);
      error.code = 40001;
      throw error;
    }

    const { matchData, aiModel } = await analyzeJobMatch(
      parsedData,
      rawText,
      jobTitle,
      jobDescription
    );

    const record = await JobMatch.create({
      task_id: taskId,
      user_id: userId,
      job_title: jobTitle,
      job_description: jobDescription,
      match_data: matchData,
      match_score: matchData.matchScore,
      ai_model: aiModel,
    });

    results.push(formatJobMatch(record, {}));
  }

  return results;
}

async function listJobMatches(taskId, userId) {
  await getParseTaskWithResume(taskId, userId);

  const matches = await JobMatch.findAll({
    where: { task_id: taskId, user_id: userId },
    order: [['created_at', 'DESC']],
  });

  const feedbackMap = await listFeedbacksByMatchIds(
    matches.map((match) => match.id),
    userId
  );

  return matches.map((match) => formatJobMatch(match, feedbackMap[match.id] || {}));
}

async function deleteJobMatch(taskId, matchId, userId) {
  const match = await JobMatch.findOne({
    where: { id: matchId, task_id: taskId, user_id: userId },
  });

  if (!match) {
    const error = new Error('岗位匹配记录不存在');
    error.code = 40401;
    throw error;
  }

  await match.destroy();
  return true;
}

function formatJobMatch(record, feedbacks = {}) {
  return {
    id: record.id,
    taskId: record.task_id,
    jobTitle: record.job_title,
    jobDescription: record.job_description,
    matchScore: Number(record.match_score),
    matchData: record.match_data,
    aiModel: record.ai_model,
    createdAt: record.created_at,
    feedbacks,
  };
}

module.exports = {
  createJobMatches,
  listJobMatches,
  deleteJobMatch,
};

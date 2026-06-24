const { AnalysisTask, AnalysisResult, Resume, JobMatch, SuggestionFeedback } = require('../models');
const { regenerateSuggestion: aiRegenerateSuggestion } = require('./jdMatchService');

const SUGGESTION_TYPES = ['improvement', 'resume_suggestion'];
const ACCEPTANCE_VALUES = ['accepted', 'rejected'];

function buildTargetKey(suggestionType, targetIndex) {
  const prefix = suggestionType === 'improvement' ? 'improvements' : 'resumeSuggestions';
  return `${prefix}[${targetIndex}]`;
}

async function getOwnedMatch(matchId, taskId, userId) {
  const match = await JobMatch.findOne({
    where: { id: matchId, task_id: taskId, user_id: userId },
  });

  if (!match) {
    const error = new Error('岗位匹配记录不存在');
    error.code = 40401;
    throw error;
  }

  return match;
}

function validateSuggestionTarget(match, suggestionType, targetIndex) {
  const matchData = match.match_data || {};
  const list =
    suggestionType === 'improvement' ? matchData.improvements : matchData.resumeSuggestions;

  if (!Array.isArray(list) || targetIndex < 0 || targetIndex >= list.length) {
    const error = new Error('建议索引无效');
    error.code = 40001;
    throw error;
  }
}

async function listFeedbacksByMatchIds(matchIds, userId) {
  if (!matchIds.length) return {};

  const rows = await SuggestionFeedback.findAll({
    where: { match_id: matchIds, user_id: userId },
    order: [['updated_at', 'DESC']],
  });

  const grouped = {};

  for (const row of rows) {
    if (!grouped[row.match_id]) grouped[row.match_id] = {};
    const key = buildTargetKey(row.suggestion_type, row.target_index);
    grouped[row.match_id][key] = row.acceptance;
  }

  return grouped;
}

async function listFeedbacks(matchId, taskId, userId) {
  await getOwnedMatch(matchId, taskId, userId);

  const rows = await SuggestionFeedback.findAll({
    where: { match_id: matchId, user_id: userId },
    order: [['updated_at', 'DESC']],
  });

  const feedbacks = {};
  for (const row of rows) {
    feedbacks[buildTargetKey(row.suggestion_type, row.target_index)] = row.acceptance;
  }

  return feedbacks;
}

async function upsertFeedback(matchId, taskId, userId, { suggestionType, targetIndex, acceptance }) {
  if (!SUGGESTION_TYPES.includes(suggestionType)) {
    const error = new Error('无效的建议类型');
    error.code = 40001;
    throw error;
  }

  if (!ACCEPTANCE_VALUES.includes(acceptance)) {
    const error = new Error('无效的反馈类型');
    error.code = 40001;
    throw error;
  }

  const index = Number(targetIndex);
  if (!Number.isInteger(index) || index < 0) {
    const error = new Error('建议索引无效');
    error.code = 40001;
    throw error;
  }

  const match = await getOwnedMatch(matchId, taskId, userId);
  validateSuggestionTarget(match, suggestionType, index);

  const [record] = await SuggestionFeedback.upsert(
    {
      match_id: matchId,
      user_id: userId,
      suggestion_type: suggestionType,
      target_index: index,
      acceptance,
    },
    {
      returning: true,
    }
  );

  return {
    targetKey: buildTargetKey(suggestionType, index),
    acceptance: record.acceptance,
  };
}

async function regenerateSuggestion(matchId, taskId, userId, { suggestionType, targetIndex, userComment }) {
  if (!SUGGESTION_TYPES.includes(suggestionType)) {
    const error = new Error('无效的建议类型');
    error.code = 40001;
    throw error;
  }

  const index = Number(targetIndex);
  if (!Number.isInteger(index) || index < 0) {
    const error = new Error('建议索引无效');
    error.code = 40001;
    throw error;
  }

  const match = await getOwnedMatch(matchId, taskId, userId);
  validateSuggestionTarget(match, suggestionType, index);

  const feedback = await SuggestionFeedback.findOne({
    where: {
      match_id: matchId,
      user_id: userId,
      suggestion_type: suggestionType,
      target_index: index,
    },
  });

  if (!feedback) {
    const error = new Error('请先对这条建议提交反馈后再重新生成');
    error.code = 40001;
    throw error;
  }

  const task = await AnalysisTask.findOne({
    where: { id: taskId, user_id: userId },
    include: [
      { model: Resume, as: 'resume' },
      { model: AnalysisResult, as: 'result' },
    ],
  });

  if (!task?.result?.parsed_data) {
    const error = new Error('简历解析数据不存在');
    error.code = 40001;
    throw error;
  }

  const matchData = JSON.parse(JSON.stringify(match.match_data || {}));
  const originalContent =
    suggestionType === 'improvement'
      ? matchData.improvements[index]
      : matchData.resumeSuggestions[index];

  const { content } = await aiRegenerateSuggestion({
    parsedData: task.result.parsed_data,
    rawText: task.resume?.raw_text || '',
    jobTitle: match.job_title,
    jobDescription: match.job_description,
    suggestionType,
    originalContent,
    acceptance: feedback.acceptance,
    userComment: userComment?.trim() || '',
  });

  if (suggestionType === 'improvement') {
    if (!content?.suggestion) {
      const error = new Error('AI 未能生成有效建议');
      error.code = 50001;
      throw error;
    }
    matchData.improvements[index] = content;
  } else {
    if (!content || typeof content !== 'string') {
      const error = new Error('AI 未能生成有效建议');
      error.code = 50001;
      throw error;
    }
    matchData.resumeSuggestions[index] = content;
  }

  await match.update({ match_data: matchData });
  await feedback.destroy();

  return {
    targetKey: buildTargetKey(suggestionType, index),
    suggestionType,
    targetIndex: index,
    content,
    matchData,
  };
}

module.exports = {
  listFeedbacks,
  listFeedbacksByMatchIds,
  upsertFeedback,
  regenerateSuggestion,
  buildTargetKey,
};

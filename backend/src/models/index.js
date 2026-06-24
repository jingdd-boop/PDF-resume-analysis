const sequelize = require('../config/database');
const User = require('./User');
const Resume = require('./Resume');
const AnalysisTask = require('./AnalysisTask');
const AnalysisResult = require('./AnalysisResult');
const JobMatch = require('./JobMatch');
const SuggestionFeedback = require('./SuggestionFeedback');

User.hasMany(Resume, { foreignKey: 'user_id', as: 'resumes' });
Resume.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(AnalysisTask, { foreignKey: 'user_id', as: 'analysisTasks' });
AnalysisTask.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Resume.hasMany(AnalysisTask, { foreignKey: 'resume_id', as: 'tasks' });
AnalysisTask.belongsTo(Resume, { foreignKey: 'resume_id', as: 'resume' });

AnalysisTask.hasOne(AnalysisResult, { foreignKey: 'task_id', as: 'result' });
AnalysisResult.belongsTo(AnalysisTask, { foreignKey: 'task_id', as: 'task' });

User.hasMany(JobMatch, { foreignKey: 'user_id', as: 'jobMatches' });
JobMatch.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

AnalysisTask.hasMany(JobMatch, { foreignKey: 'task_id', as: 'jobMatches' });
JobMatch.belongsTo(AnalysisTask, { foreignKey: 'task_id', as: 'task' });

User.hasMany(SuggestionFeedback, { foreignKey: 'user_id', as: 'suggestionFeedbacks' });
SuggestionFeedback.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

JobMatch.hasMany(SuggestionFeedback, { foreignKey: 'match_id', as: 'suggestionFeedbacks' });
SuggestionFeedback.belongsTo(JobMatch, { foreignKey: 'match_id', as: 'jobMatch' });

module.exports = {
  sequelize,
  User,
  Resume,
  AnalysisTask,
  AnalysisResult,
  JobMatch,
  SuggestionFeedback,
};

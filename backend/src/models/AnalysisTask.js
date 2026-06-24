const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AnalysisTask = sequelize.define(
  'AnalysisTask',
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    resume_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    user_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    task_type: {
      type: DataTypes.ENUM('parse', 'full', 'jd_match'),
      defaultValue: 'parse',
    },
    status: {
      type: DataTypes.ENUM('queued', 'processing', 'completed', 'failed'),
      defaultValue: 'queued',
    },
    error_message: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    retry_count: {
      type: DataTypes.TINYINT.UNSIGNED,
      defaultValue: 0,
    },
    started_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    completed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'analysis_tasks',
  }
);

module.exports = AnalysisTask;

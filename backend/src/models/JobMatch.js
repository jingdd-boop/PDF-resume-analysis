const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const JobMatch = sequelize.define(
  'JobMatch',
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    task_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    user_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    job_title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    job_description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    match_data: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    match_score: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
    },
    ai_model: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
  },
  {
    tableName: 'job_matches',
  }
);

module.exports = JobMatch;

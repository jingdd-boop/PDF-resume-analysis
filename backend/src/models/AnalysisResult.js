const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AnalysisResult = sequelize.define(
  'AnalysisResult',
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    task_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      unique: true,
    },
    parsed_data: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    extract_method: {
      type: DataTypes.ENUM('pdf-parse', 'ocr'),
      defaultValue: 'pdf-parse',
    },
    ai_model: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    ai_tokens_used: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
  },
  {
    tableName: 'analysis_results',
  }
);

module.exports = AnalysisResult;

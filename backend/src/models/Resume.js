const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Resume = sequelize.define(
  'Resume',
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    original_filename: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    stored_filename: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    file_path: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    file_size: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    file_hash: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    page_count: {
      type: DataTypes.INTEGER.UNSIGNED,
      defaultValue: 0,
    },
    raw_text: {
      type: DataTypes.TEXT('medium'),
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM('pending', 'parsing', 'parsed', 'failed'),
      defaultValue: 'pending',
    },
  },
  {
    tableName: 'resumes',
  }
);

module.exports = Resume;

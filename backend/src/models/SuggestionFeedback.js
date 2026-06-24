const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SuggestionFeedback = sequelize.define(
  'SuggestionFeedback',
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    match_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    user_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
    },
    suggestion_type: {
      type: DataTypes.ENUM('improvement', 'resume_suggestion'),
      allowNull: false,
    },
    target_index: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    acceptance: {
      type: DataTypes.ENUM('accepted', 'rejected'),
      allowNull: false,
    },
  },
  {
    tableName: 'suggestion_feedbacks',
    indexes: [
      {
        unique: true,
        name: 'uk_suggestion_feedback',
        fields: ['match_id', 'user_id', 'suggestion_type', 'target_index'],
      },
    ],
  }
);

module.exports = SuggestionFeedback;

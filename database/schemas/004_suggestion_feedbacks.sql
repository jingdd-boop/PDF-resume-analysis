-- Phase 3+: 建议反馈表
USE resume_analyzer;

CREATE TABLE IF NOT EXISTS suggestion_feedbacks (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  match_id        BIGINT UNSIGNED NOT NULL,
  user_id         BIGINT UNSIGNED NOT NULL,
  suggestion_type ENUM('improvement', 'resume_suggestion') NOT NULL,
  target_index    INT UNSIGNED    NOT NULL,
  acceptance      ENUM('accepted', 'rejected') NOT NULL,
  created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_suggestion_feedback (match_id, user_id, suggestion_type, target_index),
  KEY idx_suggestion_feedbacks_match_id (match_id),
  KEY idx_suggestion_feedbacks_user_id (user_id),
  CONSTRAINT fk_suggestion_feedbacks_match_id FOREIGN KEY (match_id) REFERENCES job_matches(id) ON DELETE CASCADE,
  CONSTRAINT fk_suggestion_feedbacks_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

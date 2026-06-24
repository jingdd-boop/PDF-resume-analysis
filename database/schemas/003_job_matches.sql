-- Phase 3: 岗位匹配分析表
USE resume_analyzer;

CREATE TABLE IF NOT EXISTS job_matches (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  task_id         BIGINT UNSIGNED NOT NULL,
  user_id         BIGINT UNSIGNED NOT NULL,
  job_title       VARCHAR(200)    NOT NULL,
  job_description TEXT            NOT NULL,
  match_data      JSON            NOT NULL,
  match_score     DECIMAL(5,2)    DEFAULT NULL,
  ai_model        VARCHAR(50)     DEFAULT NULL,
  created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_job_matches_task_id (task_id),
  KEY idx_job_matches_user_id (user_id),
  CONSTRAINT fk_job_matches_task_id FOREIGN KEY (task_id) REFERENCES analysis_tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_job_matches_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

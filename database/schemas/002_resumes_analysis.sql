-- Phase 2: 简历与分析相关表
USE resume_analyzer;

CREATE TABLE IF NOT EXISTS resumes (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id           BIGINT UNSIGNED NOT NULL,
  original_filename VARCHAR(255)    NOT NULL,
  stored_filename   VARCHAR(255)    NOT NULL,
  file_path         VARCHAR(500)    NOT NULL,
  file_size         INT UNSIGNED    NOT NULL,
  file_hash         VARCHAR(64)     NOT NULL,
  page_count        INT UNSIGNED    DEFAULT 0,
  raw_text          MEDIUMTEXT      DEFAULT NULL,
  status            ENUM('pending','parsing','parsed','failed') NOT NULL DEFAULT 'pending',
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_resumes_user_id (user_id),
  KEY idx_resumes_file_hash (user_id, file_hash),
  CONSTRAINT fk_resumes_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS analysis_tasks (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  resume_id     BIGINT UNSIGNED NOT NULL,
  user_id       BIGINT UNSIGNED NOT NULL,
  task_type     ENUM('parse','full','jd_match') NOT NULL DEFAULT 'parse',
  status        ENUM('queued','processing','completed','failed') NOT NULL DEFAULT 'queued',
  error_message TEXT            DEFAULT NULL,
  retry_count   TINYINT UNSIGNED NOT NULL DEFAULT 0,
  started_at    DATETIME        DEFAULT NULL,
  completed_at  DATETIME        DEFAULT NULL,
  created_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tasks_user_id (user_id),
  KEY idx_tasks_resume_id (resume_id),
  KEY idx_tasks_status (status),
  CONSTRAINT fk_tasks_resume_id FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  CONSTRAINT fk_tasks_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS analysis_results (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  task_id        BIGINT UNSIGNED NOT NULL,
  parsed_data    JSON            NOT NULL,
  extract_method ENUM('pdf-parse','ocr') NOT NULL DEFAULT 'pdf-parse',
  ai_model       VARCHAR(50)     DEFAULT NULL,
  ai_tokens_used INT UNSIGNED    DEFAULT NULL,
  created_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_results_task_id (task_id),
  CONSTRAINT fk_results_task_id FOREIGN KEY (task_id) REFERENCES analysis_tasks(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

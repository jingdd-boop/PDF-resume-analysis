-- Migration: 001_create_users
-- 与 schemas/001_users.sql 保持一致，供手动迁移参考

CREATE TABLE IF NOT EXISTS users (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email         VARCHAR(255)    NOT NULL,
  password_hash VARCHAR(255)    NOT NULL,
  nickname      VARCHAR(100)    DEFAULT NULL,
  avatar_url    VARCHAR(500)    DEFAULT NULL,
  role          ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  status        TINYINT         NOT NULL DEFAULT 1 COMMENT '0=disabled 1=active',
  created_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

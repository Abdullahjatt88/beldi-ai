-- =========================================================
-- Beldi AI by Build X - MariaDB / MySQL Server Database Schema
-- Compatible with MariaDB 10.3+, MySQL 5.7+, MySQL 8.0+
-- Encoding: UTF-8 (utf8mb4_unicode_ci)
-- =========================================================

-- Create Database if not exists
CREATE DATABASE IF NOT EXISTS `beldi_ai` 
  DEFAULT CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;

USE `beldi_ai`;

-- Set SQL Modes for strict and safe production execution
SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------
-- Table: users
-- Stores registered user accounts, authentication, and roles
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` VARCHAR(128) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `role` ENUM('free', 'premium', 'developer', 'owner') NOT NULL DEFAULT 'free',
  `uploads_count` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_users_email` (`email`),
  KEY `idx_users_role` (`role`),
  KEY `idx_users_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- Table: sessions
-- Stores conversation threads and project work sessions
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `sessions`;
CREATE TABLE `sessions` (
  `id` VARCHAR(128) NOT NULL,
  `user_id` VARCHAR(128) DEFAULT NULL,
  `title` VARCHAR(255) NOT NULL,
  `mode` VARCHAR(64) NOT NULL DEFAULT 'chat',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sessions_user_id` (`user_id`),
  KEY `idx_sessions_updated_at` (`updated_at`),
  CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- Table: messages
-- Stores chat messages, AI completions, and attachments
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `messages`;
CREATE TABLE `messages` (
  `id` VARCHAR(128) NOT NULL,
  `session_id` VARCHAR(128) NOT NULL,
  `sender` VARCHAR(64) NOT NULL,
  `content` LONGTEXT NOT NULL,
  `timestamp` VARCHAR(128) NOT NULL,
  `attachments_json` LONGTEXT DEFAULT NULL,
  `artifact_json` LONGTEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_messages_session_id` (`session_id`),
  CONSTRAINT `fk_messages_session` FOREIGN KEY (`session_id`) REFERENCES `sessions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- Table: artifacts
-- Stores generated apps, games, code snippets, and websites
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `artifacts`;
CREATE TABLE `artifacts` (
  `id` VARCHAR(128) NOT NULL,
  `session_id` VARCHAR(128) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `type` VARCHAR(64) NOT NULL DEFAULT 'html',
  `code` LONGTEXT NOT NULL,
  `language` VARCHAR(64) NOT NULL DEFAULT 'html',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_artifacts_session_id` (`session_id`),
  CONSTRAINT `fk_artifacts_session` FOREIGN KEY (`session_id`) REFERENCES `sessions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- Table: feedback_reports
-- Stores bug reports, feature suggestions, and user feedback
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `feedback_reports`;
CREATE TABLE `feedback_reports` (
  `id` VARCHAR(128) NOT NULL,
  `user_email` VARCHAR(255) DEFAULT NULL,
  `subject` VARCHAR(255) NOT NULL,
  `message` LONGTEXT NOT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'pending',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_feedback_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- Table: system_config
-- Stores platform settings, AI model configs, and parameters
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `system_config`;
CREATE TABLE `system_config` (
  `config_key` VARCHAR(128) NOT NULL,
  `config_value` LONGTEXT NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- Seed Initial Configurations & Default Owners
-- ---------------------------------------------------------
INSERT INTO `system_config` (`config_key`, `config_value`) VALUES
('app_name', 'Beldi AI'),
('creator_brand', 'Build X'),
('support_instagram', '@build_x_official'),
('free_upload_limit', '10')
ON DUPLICATE KEY UPDATE `config_value` = VALUES(`config_value`);

SET FOREIGN_KEY_CHECKS = 1;

-- =========================================================
-- End of MariaDB Database Schema
-- =========================================================

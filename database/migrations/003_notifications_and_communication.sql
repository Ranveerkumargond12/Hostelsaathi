-- Phase 6: Complete Notification & Communication System Migration

ALTER TABLE `notifications`
  ADD COLUMN `notification_type` VARCHAR(50) NOT NULL DEFAULT 'general' AFTER `user_id`,
  ADD COLUMN `related_booking_id` INT UNSIGNED NULL AFTER `message`,
  ADD COLUMN `related_payment_id` INT UNSIGNED NULL AFTER `related_booking_id`,
  ADD COLUMN `action_url` VARCHAR(255) NULL AFTER `related_payment_id`,
  ADD COLUMN `dedup_key` VARCHAR(120) NULL AFTER `action_url`,
  ADD INDEX `idx_notifications_user_read` (`user_id`, `is_read`),
  ADD INDEX `idx_notifications_created` (`created_at`),
  ADD INDEX `idx_notifications_type` (`notification_type`),
  ADD UNIQUE KEY `uq_notifications_dedup` (`user_id`, `dedup_key`);

CREATE TABLE IF NOT EXISTS `push_subscriptions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `endpoint` VARCHAR(500) NOT NULL,
  `endpoint_hash` CHAR(64) NOT NULL,
  `p256dh` VARCHAR(255) NOT NULL,
  `auth_key` VARCHAR(255) NOT NULL,
  `user_agent` VARCHAR(255) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_used_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_push_endpoint_hash` (`endpoint_hash`),
  KEY `idx_push_user_active` (`user_id`, `is_active`),
  CONSTRAINT `fk_push_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notification_delivery_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `notification_id` INT UNSIGNED NULL,
  `user_id` INT UNSIGNED NULL,
  `channel` ENUM('in_app', 'email', 'push', 'whatsapp') NOT NULL,
  `recipient` VARCHAR(190) NULL,
  `subject` VARCHAR(200) NULL,
  `status` ENUM('queued', 'sent', 'failed', 'skipped') NOT NULL DEFAULT 'queued',
  `attempts` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `error_message` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ndl_channel_status` (`channel`, `status`),
  KEY `idx_ndl_user` (`user_id`),
  KEY `idx_ndl_created` (`created_at`),
  CONSTRAINT `fk_ndl_notification` FOREIGN KEY (`notification_id`) REFERENCES `notifications` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ndl_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notification_announcements` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `admin_id` INT UNSIGNED NOT NULL,
  `target_audience` ENUM('students', 'owners', 'selected', 'all') NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `message` TEXT NOT NULL,
  `recipient_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_na_admin` (`admin_id`),
  KEY `idx_na_created` (`created_at`),
  CONSTRAINT `fk_na_admin` FOREIGN KEY (`admin_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

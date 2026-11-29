-- ============================================================================
-- HostelSaathi – Proposed Non-Destructive Additive Migration for Hostinger
-- Target DB : u798858760_hostelsaathi (currently 12 tables from hostelsaathi.sql)
-- Purpose   : Upgrade 12-table base schema to full 21-table application schema
--             WITHOUT dropping tables, deleting data, or resetting AUTO_INCREMENT.
-- Compatibility: MySQL 8.0+ and MariaDB 10.3+ (no DELIMITER / CREATE PROCEDURE)
-- IMPORTANT : Take a full phpMyAdmin Export backup BEFORE running this file.
-- ============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET NAMES utf8mb4;
SET time_zone = "+05:30";

-- ----------------------------------------------------------------------------
-- 1. Extend existing `bookings` table (Phase 5 payment & cancellation columns)
-- ----------------------------------------------------------------------------
ALTER TABLE `bookings`
  ADD COLUMN `check_out` DATE DEFAULT NULL AFTER `check_in`,
  ADD COLUMN `total_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `number_of_beds`,
  ADD COLUMN `payment_status` ENUM('unpaid', 'pending', 'paid', 'failed', 'refunded', 'partial_refund') NOT NULL DEFAULT 'unpaid' AFTER `booking_status`,
  ADD COLUMN `cancelled_at` TIMESTAMP NULL DEFAULT NULL AFTER `created_at`;

-- ----------------------------------------------------------------------------
-- 2. Extend existing `notifications` table (Phase 6 notification columns & keys)
-- ----------------------------------------------------------------------------
ALTER TABLE `notifications`
  ADD COLUMN `notification_type` VARCHAR(50) NOT NULL DEFAULT 'general' AFTER `user_id`,
  ADD COLUMN `related_booking_id` INT UNSIGNED NULL AFTER `message`,
  ADD COLUMN `related_payment_id` INT UNSIGNED NULL AFTER `related_booking_id`,
  ADD COLUMN `action_url` VARCHAR(255) NULL AFTER `related_payment_id`,
  ADD COLUMN `dedup_key` VARCHAR(120) NULL AFTER `action_url`,
  ADD INDEX `idx_notifications_user_read` (`user_id`, `is_read`),
  ADD INDEX `idx_notifications_created` (`created_at`),
  ADD INDEX `idx_notifications_type` (`notification_type`),
  ADD INDEX `idx_notifications_user_type` (`user_id`, `notification_type`, `is_read`),
  ADD UNIQUE KEY `uq_notifications_dedup` (`user_id`, `dedup_key`);

-- ----------------------------------------------------------------------------
-- 3. Create 9 missing tables (Phase 5 Payments + Phase 6 Notifications)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `platform_settings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `setting_key` VARCHAR(80) NOT NULL,
  `setting_value` VARCHAR(255) NOT NULL,
  `updated_by` INT UNSIGNED DEFAULT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_platform_setting_key` (`setting_key`),
  CONSTRAINT `fk_settings_user` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `platform_settings` (`setting_key`, `setting_value`) VALUES
('commission_percentage', '10.00');

CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `razorpay_order_id` VARCHAR(100) NOT NULL,
  `razorpay_payment_id` VARCHAR(100) DEFAULT NULL,
  `razorpay_signature` VARCHAR(255) DEFAULT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
  `payment_status` ENUM('created', 'authorized', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'created',
  `payment_method` VARCHAR(60) DEFAULT NULL,
  `signature_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `refund_id` VARCHAR(100) DEFAULT NULL,
  `refund_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `refunded_at` TIMESTAMP NULL DEFAULT NULL,
  `failure_reason` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_order_id` (`razorpay_order_id`),
  UNIQUE KEY `uq_payments_payment_id` (`razorpay_payment_id`),
  KEY `idx_payments_booking` (`booking_id`),
  KEY `idx_payments_user` (`user_id`),
  KEY `idx_payments_status` (`payment_status`),
  KEY `idx_payments_status_created` (`payment_status`, `created_at`),
  CONSTRAINT `fk_payments_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `owner_payouts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `owner_id` INT UNSIGNED NOT NULL,
  `processed_by` INT UNSIGNED DEFAULT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `payout_reference` VARCHAR(120) NOT NULL,
  `payout_status` ENUM('pending', 'completed', 'failed') NOT NULL DEFAULT 'completed',
  `notes` VARCHAR(255) DEFAULT NULL,
  `paid_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_owner_payout_ref` (`payout_reference`),
  KEY `idx_payouts_owner` (`owner_id`),
  KEY `idx_payouts_status` (`payout_status`),
  CONSTRAINT `fk_payouts_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payouts_admin` FOREIGN KEY (`processed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `commission_transactions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id` INT UNSIGNED NOT NULL,
  `payment_id` INT UNSIGNED NOT NULL,
  `owner_id` INT UNSIGNED NOT NULL,
  `gross_amount` DECIMAL(10, 2) NOT NULL,
  `platform_commission` DECIMAL(10, 2) NOT NULL,
  `owner_earning` DECIMAL(10, 2) NOT NULL,
  `commission_percentage` DECIMAL(5, 2) NOT NULL,
  `payout_status` ENUM('pending', 'eligible', 'paid', 'reversed') NOT NULL DEFAULT 'pending',
  `payout_id` INT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_commission_booking` (`booking_id`),
  KEY `idx_comm_owner` (`owner_id`),
  KEY `idx_comm_payout_status` (`payout_status`),
  CONSTRAINT `fk_comm_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comm_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comm_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comm_payout` FOREIGN KEY (`payout_id`) REFERENCES `owner_payouts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `webhook_events` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `event_id` VARCHAR(120) NOT NULL,
  `event_type` VARCHAR(80) NOT NULL,
  `processing_status` ENUM('processed', 'ignored', 'failed') NOT NULL DEFAULT 'processed',
  `payload_hash` VARCHAR(64) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_webhook_event_id` (`event_id`),
  KEY `idx_webhook_type` (`event_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payment_audit_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_user_id` INT UNSIGNED DEFAULT NULL,
  `action` VARCHAR(80) NOT NULL,
  `entity_type` VARCHAR(40) NOT NULL,
  `entity_id` INT UNSIGNED DEFAULT NULL,
  `details` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_entity` (`entity_type`, `entity_id`),
  KEY `idx_audit_actor` (`actor_user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

-- ----------------------------------------------------------------------------
-- 4. Add Phase 7 performance indexes on existing base tables
-- ----------------------------------------------------------------------------
ALTER TABLE `hostels`
  ADD INDEX `idx_hostels_status_featured` (`approval_status`, `is_featured`, `created_at`),
  ADD INDEX `idx_hostels_city_status` (`city`, `approval_status`),
  ADD INDEX `idx_hostels_status_rent` (`approval_status`, `monthly_rent`),
  ADD FULLTEXT INDEX `idx_hostels_fulltext` (`hostel_name`, `city`, `locality`, `nearby_college`);

ALTER TABLE `bookings`
  ADD INDEX `idx_bookings_user_status` (`user_id`, `booking_status`),
  ADD INDEX `idx_bookings_room_status` (`room_id`, `booking_status`),
  ADD INDEX `idx_bookings_payment_status` (`payment_status`),
  ADD INDEX `idx_bookings_created` (`created_at`);

ALTER TABLE `reviews`
  ADD INDEX `idx_reviews_hostel_rating` (`hostel_id`, `rating`),
  ADD INDEX `idx_reviews_user` (`user_id`);

ALTER TABLE `hostel_images`
  ADD INDEX `idx_hi_hostel_primary` (`hostel_id`, `is_primary`);

ALTER TABLE `favorites`
  ADD INDEX `idx_favorites_user_hostel` (`user_id`, `hostel_id`);

ALTER TABLE `rooms`
  ADD INDEX `idx_rooms_hostel_beds` (`hostel_id`, `available_beds`),
  ADD INDEX `idx_rooms_hostel_type_beds` (`hostel_id`, `room_type`, `available_beds`);

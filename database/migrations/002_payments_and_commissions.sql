-- ============================================================================
-- HostelSaathi Phase 5 Migration: Payments, Commissions, Payouts & Webhooks
-- ============================================================================

-- 1. Extend bookings with check_out, server-computed total_amount, payment_status
ALTER TABLE `bookings`
  ADD COLUMN `check_out` DATE DEFAULT NULL AFTER `check_in`,
  ADD COLUMN `total_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `number_of_beds`,
  ADD COLUMN `payment_status` ENUM('unpaid', 'pending', 'paid', 'failed', 'refunded', 'partial_refund') NOT NULL DEFAULT 'unpaid' AFTER `booking_status`,
  ADD COLUMN `cancelled_at` TIMESTAMP NULL DEFAULT NULL AFTER `created_at`;

-- 2. Platform settings (admin-configurable commission percentage)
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

-- 3. Payments table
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
  CONSTRAINT `fk_payments_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Owner payouts table (created before commission_transactions for FK)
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

-- 5. Commission transactions table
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

-- 6. Webhook events table (idempotency)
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

-- 7. Payment audit logs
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

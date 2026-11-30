-- Existing rooms remain visible (DEFAULT 1). New room drafts are hidden until
-- the owner uploads at least one photo and explicitly publishes the room.
ALTER TABLE `rooms`
  ADD COLUMN `is_published` TINYINT(1) NOT NULL DEFAULT 1 AFTER `facilities`;

CREATE TABLE IF NOT EXISTS `room_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `room_id` INT UNSIGNED NOT NULL,
  `image_path` VARCHAR(500) NOT NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_room_images_room` (`room_id`),
  CONSTRAINT `fk_room_images_room` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

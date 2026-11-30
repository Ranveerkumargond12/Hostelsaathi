-- ============================================================================
-- HostelSaathi MySQL Database Schema & Sample Data
-- Hosting DB  : u798858760_hostelsaathi
-- DB User     : u798858760_hostelsaathi
-- Tagline     : Find Your Home Away From Home
-- Import Tip  : Select database "u798858760_hostelsaathi" in phpMyAdmin FIRST,
--               then import this file. Do NOT run CREATE DATABASE.
-- ============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET NAMES utf8mb4;
SET time_zone = "+05:30";

-- ----------------------------------------------------------------------------
-- 1. users
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('student', 'professional', 'owner', 'admin') NOT NULL DEFAULT 'student',
  `preferred_language` VARCHAR(10) NOT NULL DEFAULT 'en',
  `profile_image` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  UNIQUE KEY `uq_users_phone` (`phone`),
  KEY `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. cities
-- ----------------------------------------------------------------------------
CREATE TABLE `cities` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `city_name` VARCHAR(80) NOT NULL,
  `state_name` VARCHAR(80) NOT NULL,
  `image_url` VARCHAR(500) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cities_name` (`city_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. hostels
-- ----------------------------------------------------------------------------
CREATE TABLE `hostels` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `owner_id` INT UNSIGNED NOT NULL,
  `hostel_name` VARCHAR(180) NOT NULL,
  `slug` VARCHAR(200) NOT NULL,
  `city` VARCHAR(80) NOT NULL,
  `locality` VARCHAR(120) NOT NULL,
  `address` VARCHAR(300) NOT NULL,
  `description` TEXT NOT NULL,
  `gender_type` ENUM('boys', 'girls', 'co-living') NOT NULL DEFAULT 'boys',
  `monthly_rent` DECIMAL(10, 2) NOT NULL,
  `contact_phone` VARCHAR(20) NOT NULL,
  `property_type` VARCHAR(20) NOT NULL DEFAULT 'hostel',
  `contact_person_name` VARCHAR(120) DEFAULT NULL,
  `alternate_contact_phone` VARCHAR(20) DEFAULT NULL,
  `contact_email` VARCHAR(160) DEFAULT NULL,
  `country` VARCHAR(80) NOT NULL DEFAULT 'India',
  `state` VARCHAR(80) NOT NULL DEFAULT '',
  `nearby_landmark` VARCHAR(180) DEFAULT NULL,
  `nearby_college` VARCHAR(180) DEFAULT NULL,
  `distance_from_college` VARCHAR(60) DEFAULT NULL,
  `nearby_transport` VARCHAR(200) DEFAULT NULL,
  `hostel_rules` TEXT DEFAULT NULL,
  `latitude` DECIMAL(10, 7) DEFAULT NULL,
  `longitude` DECIMAL(10, 7) DEFAULT NULL,
  `approval_status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `availability` TINYINT(1) NOT NULL DEFAULT 1,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hostels_slug` (`slug`),
  KEY `idx_hostels_owner` (`owner_id`),
  KEY `idx_hostels_city` (`city`),
  KEY `idx_hostels_gender` (`gender_type`),
  KEY `idx_hostels_status` (`approval_status`),
  KEY `idx_hostels_rent` (`monthly_rent`),
  CONSTRAINT `fk_hostels_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. rooms
-- ----------------------------------------------------------------------------
CREATE TABLE `rooms` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `hostel_id` INT UNSIGNED NOT NULL,
  `room_type` ENUM('Single Sharing', 'Double Sharing', 'Triple Sharing', 'Four Sharing') NOT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `capacity` INT UNSIGNED NOT NULL DEFAULT 1,
  `available_beds` INT UNSIGNED NOT NULL DEFAULT 1,
  `is_ac` TINYINT(1) NOT NULL DEFAULT 0,
  `attached_bathroom` TINYINT(1) NOT NULL DEFAULT 1,
  `furnishing` ENUM('Furnished', 'Semi-furnished', 'Unfurnished') NOT NULL DEFAULT 'Furnished',
  `description` TEXT DEFAULT NULL,
  `facilities` VARCHAR(500) DEFAULT NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_rooms_hostel` (`hostel_id`),
  KEY `idx_rooms_type` (`room_type`),
  KEY `idx_rooms_price` (`price`),
  CONSTRAINT `fk_rooms_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4a. room_images
-- ----------------------------------------------------------------------------
CREATE TABLE `room_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `room_id` INT UNSIGNED NOT NULL,
  `image_path` VARCHAR(500) NOT NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_room_images_room` (`room_id`),
  CONSTRAINT `fk_room_images_room` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. hostel_images
-- ----------------------------------------------------------------------------
CREATE TABLE `hostel_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `hostel_id` INT UNSIGNED NOT NULL,
  `image_path` VARCHAR(500) NOT NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_images_hostel` (`hostel_id`),
  CONSTRAINT `fk_images_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. facilities
-- ----------------------------------------------------------------------------
CREATE TABLE `facilities` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `facility_name` VARCHAR(80) NOT NULL,
  `icon_key` VARCHAR(40) DEFAULT 'check',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_facilities_name` (`facility_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. hostel_facilities
-- ----------------------------------------------------------------------------
CREATE TABLE `hostel_facilities` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `hostel_id` INT UNSIGNED NOT NULL,
  `facility_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hostel_facility` (`hostel_id`, `facility_id`),
  KEY `idx_hf_facility` (`facility_id`),
  CONSTRAINT `fk_hf_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_hf_facility` FOREIGN KEY (`facility_id`) REFERENCES `facilities` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. bookings
-- ----------------------------------------------------------------------------
CREATE TABLE `bookings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `hostel_id` INT UNSIGNED NOT NULL,
  `room_id` INT UNSIGNED NOT NULL,
  `check_in` DATE NOT NULL,
  `number_of_beds` INT UNSIGNED NOT NULL DEFAULT 1,
  `number_of_rooms` INT UNSIGNED NOT NULL DEFAULT 1,
  `inventory_reserved` TINYINT(1) NOT NULL DEFAULT 0,
  `special_requirements` TEXT DEFAULT NULL,
  `contact_phone` VARCHAR(20) DEFAULT NULL,
  `booking_status` ENUM('pending', 'approved', 'rejected', 'cancelled') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_bookings_user` (`user_id`),
  KEY `idx_bookings_hostel` (`hostel_id`),
  KEY `idx_bookings_room` (`room_id`),
  KEY `idx_bookings_status` (`booking_status`),
  CONSTRAINT `fk_bookings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bookings_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bookings_room` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. favorites
-- ----------------------------------------------------------------------------
CREATE TABLE `favorites` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `hostel_id` INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_favorite` (`user_id`, `hostel_id`),
  KEY `idx_favorites_hostel` (`hostel_id`),
  CONSTRAINT `fk_favorites_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_favorites_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. reviews
-- ----------------------------------------------------------------------------
CREATE TABLE `reviews` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `hostel_id` INT UNSIGNED NOT NULL,
  `rating` TINYINT UNSIGNED NOT NULL,
  `review_text` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_hostel_review` (`user_id`, `hostel_id`),
  KEY `idx_reviews_hostel` (`hostel_id`),
  CONSTRAINT `fk_reviews_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reviews_hostel` FOREIGN KEY (`hostel_id`) REFERENCES `hostels` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. notifications
-- ----------------------------------------------------------------------------
CREATE TABLE `notifications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `message` TEXT NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_user` (`user_id`),
  KEY `idx_notifications_read` (`is_read`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. contact_messages
-- ----------------------------------------------------------------------------
CREATE TABLE `contact_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `subject` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SAMPLE DATA (Demo Accounts — Password for all demo accounts: Password@123)
-- ============================================================================

INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password`, `role`, `preferred_language`, `profile_image`) VALUES
(1, 'Admin HostelSaathi', 'admin@hostelsaathi.in', '9800000001', '$2y$10$x8.FF0LrMXy3ohyqlT2a4.EaH5OzMd6uSxBBnih.FhFySGfvMoa0W', 'admin', 'en', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'),
(2, 'Aarav Sharma', 'aarav.student@example.com', '9800000002', '$2y$10$x8.FF0LrMXy3ohyqlT2a4.EaH5OzMd6uSxBBnih.FhFySGfvMoa0W', 'student', 'en', 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=200&q=80'),
(3, 'Priya Verma', 'priya.student@example.com', '9800000003', '$2y$10$x8.FF0LrMXy3ohyqlT2a4.EaH5OzMd6uSxBBnih.FhFySGfvMoa0W', 'student', 'hi', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80'),
(4, 'Rohan Kulkarni', 'rohan.pro@example.com', '9800000004', '$2y$10$x8.FF0LrMXy3ohyqlT2a4.EaH5OzMd6uSxBBnih.FhFySGfvMoa0W', 'professional', 'mr', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80'),
(5, 'Rajesh Mishra', 'rajesh.owner@example.com', '9800000005', '$2y$10$x8.FF0LrMXy3ohyqlT2a4.EaH5OzMd6uSxBBnih.FhFySGfvMoa0W', 'owner', 'en', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&q=80'),
(6, 'Meena Iyer', 'meena.owner@example.com', '9800000006', '$2y$10$x8.FF0LrMXy3ohyqlT2a4.EaH5OzMd6uSxBBnih.FhFySGfvMoa0W', 'owner', 'ta', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&q=80');

INSERT INTO `cities` (`id`, `city_name`, `state_name`, `image_url`) VALUES
(1, 'Lucknow', 'Uttar Pradesh', 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&q=80'),
(2, 'Delhi', 'Delhi NCR', 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&q=80'),
(3, 'Mumbai', 'Maharashtra', 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=600&q=80'),
(4, 'Bengaluru', 'Karnataka', 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=600&q=80'),
(5, 'Pune', 'Maharashtra', 'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=600&q=80'),
(6, 'Jaipur', 'Rajasthan', 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=600&q=80'),
(7, 'Hyderabad', 'Telangana', 'https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?w=600&q=80'),
(8, 'Chennai', 'Tamil Nadu', 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&q=80');

INSERT INTO `facilities` (`id`, `facility_name`, `icon_key`) VALUES
(1, 'AC', 'wind'),
(2, 'Wi-Fi', 'wifi'),
(3, 'Food', 'utensils'),
(4, 'Laundry', 'shirt'),
(5, 'Gym', 'dumbbell'),
(6, 'Parking', 'car'),
(7, 'CCTV', 'video'),
(8, 'Security', 'shield'),
(9, 'Attached Bathroom', 'bath');

INSERT INTO `hostels` (`id`, `owner_id`, `hostel_name`, `slug`, `city`, `locality`, `address`, `description`, `gender_type`, `monthly_rent`, `contact_phone`, `nearby_college`, `distance_from_college`, `nearby_transport`, `hostel_rules`, `latitude`, `longitude`, `approval_status`, `availability`, `is_featured`) VALUES
(1, 5, 'Gomti Scholar Residency', 'gomti-scholar-residency-lucknow', 'Lucknow', 'Gomti Nagar', 'Plot 14, Vibhuti Khand, Gomti Nagar, Lucknow 226010', '[Demo Listing] Modern student-friendly boys hostel with high-speed Wi-Fi, homestyle North Indian meals, study lounge, and 24/7 power backup near major coaching hubs.', 'boys', 5500.00, '9800000005', 'Lucknow University & IIM Lucknow', '1.2 km', 'Vibhuti Khand Bus Stop (200m), Indira Nagar Metro (1.5 km)', 'No smoking inside rooms. Entry before 10:30 PM. Visitors allowed in common lounge only.', 26.8620000, 81.0020000, 'approved', 1, 1),
(2, 5, 'Avadh Girls Haven', 'avadh-girls-haven-lucknow', 'Lucknow', 'Hazratganj', '22 Jopling Road, Hazratganj, Lucknow 226001', '[Demo Listing] Safe and comfortable girls hostel featuring biometric entry, CCTV surveillance, nutritious 3-time meals, and airy rooms.', 'girls', 6200.00, '9800000005', 'IT College & Isabella Thoburn College', '600 m', 'Hazratganj Metro Station (400m)', 'Biometric check-in mandatory. Quiet study hours after 10 PM.', 26.8505000, 80.9499000, 'approved', 1, 1),
(3, 5, 'North Campus Nest', 'north-campus-nest-delhi', 'Delhi', 'Mukherjee Nagar', 'B-42, Outram Lane, Mukherjee Nagar, Delhi 110009', '[Demo Listing] Purpose-built student accommodation steps away from Delhi University North Campus and UPSC coaching centres.', 'boys', 7800.00, '9800000005', 'Delhi University North Campus', '800 m', 'GTB Nagar Metro Station (500m)', 'ID card required at gate. No loud music after 11 PM.', 28.7041000, 77.2090000, 'approved', 1, 1),
(4, 6, 'Saraswati Girls PG & Hostel', 'saraswati-girls-pg-delhi', 'Delhi', 'Laxmi Nagar', 'F-18, Vikas Marg, Laxmi Nagar, Delhi 110092', '[Demo Listing] Affordable girls hostel with attached washrooms, RO drinking water, laundry service, and metro connectivity.', 'girls', 6800.00, '9800000006', 'IP University East Campus', '1.4 km', 'Laxmi Nagar Metro Station (250m)', '24/7 female warden on duty. Gate closes at 10:30 PM.', 28.6304000, 77.2773000, 'approved', 1, 0),
(5, 6, 'Powai Lakeview Co-Living', 'powai-lakeview-coliving-mumbai', 'Mumbai', 'Powai', 'Hiranandani Gardens, Powai, Mumbai 400076', '[Demo Listing] Premium co-living space for students and young tech professionals with coworking lounge, gym, and high-speed fiber.', 'co-living', 11500.00, '9800000006', 'IIT Bombay', '1.1 km', 'Powai Plaza Bus Stop (300m), Saki Naka Metro (3.2 km)', 'Respect quiet hours. Common kitchen must be cleaned after use.', 19.1197000, 72.9051000, 'approved', 1, 1),
(6, 5, 'Koramangala Tech Stay', 'koramangala-tech-stay-bengaluru', 'Bengaluru', 'Koramangala 4th Block', '80 Feet Road, Koramangala 4th Block, Bengaluru 560034', '[Demo Listing] Vibrant co-living hostel designed for Christ University students and startup professionals with rooftop cafe and laundry.', 'co-living', 9200.00, '9800000005', 'Christ University & Jyoti Nivas College', '1.5 km', 'Sony Signal Bus Stop (150m)', 'Smart keycard access. Guests allowed till 9 PM in lounge.', 12.9352000, 77.6245000, 'approved', 1, 1),
(7, 6, 'Kothrud Vidyarthi Bhavan', 'kothrud-vidyarthi-bhavan-pune', 'Pune', 'Kothrud', 'Paud Road, Near MIT College, Kothrud, Pune 411038', '[Demo Listing] Peaceful boys hostel ideal for engineering and management students in Kothrud with home-cooked Maharashtrian thali.', 'boys', 5800.00, '9800000006', 'MIT World Peace University', '450 m', 'Vanaz Metro Station (700m)', 'Vehicle parking pass required. Study room open 24/7.', 18.5074000, 73.8077000, 'approved', 1, 0),
(8, 5, 'Pink City Scholar Home', 'pink-city-scholar-home-jaipur', 'Jaipur', 'Malviya Nagar', 'C-19, Gaurav Tower Marg, Malviya Nagar, Jaipur 302017', '[Demo Listing] Clean, sunlit hostel with air-cooled and AC rooms, library corner, and quick access to MNIT Jaipur.', 'girls', 5200.00, '9800000005', 'MNIT Jaipur', '900 m', 'Gaurav Tower Bus Stop (200m)', 'Parents notified for late entry. Veg meals served.', 26.8549000, 75.8053000, 'approved', 1, 0),
(9, 6, 'Madhapur Cyber Co-Living', 'madhapur-cyber-coliving-hyderabad', 'Hyderabad', 'Madhapur', 'Ayyappa Society, 100 Feet Road, Madhapur, Hyderabad 500081', '[Demo Listing] Contemporary co-living hostel near HITEC City with ergonomic study desks, gym, and 24/7 security.', 'co-living', 8400.00, '9800000006', 'IIIT Hyderabad & JNTU', '3.5 km', 'Durgam Cheruvu Metro (800m)', 'No smoking in rooms. Biometric entry.', 17.4483000, 78.3915000, 'approved', 1, 0),
(10, 6, 'Guindy Campus Residency', 'guindy-campus-residency-chennai', 'Chennai', 'Guindy', 'Sardar Patel Road, Guindy, Chennai 600032', '[Demo Listing] Comfortable student hostel walking distance from Anna University and IIT Madras with South & North Indian mess.', 'boys', 6400.00, '9800000006', 'Anna University & IIT Madras', '700 m', 'Guindy Metro & Railway Station (900m)', 'Mess timings strictly followed. Quiet hours after 10:30 PM.', 13.0102000, 80.2357000, 'approved', 1, 0),
(11, 5, 'Aliganj Study Hub', 'aliganj-study-hub-lucknow', 'Lucknow', 'Aliganj', 'Sector H, Aliganj, Lucknow 226024', '[Demo Listing] Budget-friendly boys hostel with dedicated reading hall, Wi-Fi, and tiffin service (Pending Approval Demo).', 'boys', 4800.00, '9800000005', 'Integral University & Coaching Hub', '2.0 km', 'Aliganj Crossing (300m)', 'Entry before 10 PM.', 26.8910000, 80.9460000, 'pending', 1, 0);

-- Rooms for hostels
INSERT INTO `rooms` (`hostel_id`, `room_type`, `price`, `capacity`, `available_beds`, `is_ac`, `attached_bathroom`, `furnishing`, `description`, `facilities`) VALUES
(1, 'Double Sharing', 5500.00, 2, 2, 0, 1, 'Furnished', 'Spacious double-sharing room with study tables, wardrobes, and balcony.', 'Wi-Fi, Study Desk, Wardrobe, Fan'),
(1, 'Single Sharing', 8500.00, 1, 1, 1, 1, 'Furnished', 'Private AC room with attached bathroom and ergonomic study setup.', 'AC, Wi-Fi, Attached Bathroom, Study Desk'),
(1, 'Triple Sharing', 4500.00, 3, 3, 0, 1, 'Semi-furnished', 'Budget-friendly triple sharing room for college students.', 'Wi-Fi, Locker, Study Table'),
(2, 'Double Sharing', 6200.00, 2, 2, 1, 1, 'Furnished', 'Bright AC double room with full-length mirror and storage.', 'AC, Wi-Fi, Attached Bathroom, Food'),
(2, 'Single Sharing', 9200.00, 1, 1, 1, 1, 'Furnished', 'Private AC room with balcony overlooking garden.', 'AC, Wi-Fi, Attached Bathroom, Food'),
(3, 'Double Sharing', 7800.00, 2, 2, 1, 1, 'Furnished', 'Quiet study-focused double room near DU North Campus.', 'AC, Wi-Fi, Food, Study Desk'),
(3, 'Triple Sharing', 6200.00, 3, 3, 0, 1, 'Furnished', 'Well-ventilated triple sharing room with individual lamps.', 'Wi-Fi, Food, Study Desk'),
(4, 'Double Sharing', 6800.00, 2, 2, 1, 1, 'Furnished', 'Comfortable AC room with 3 meals included.', 'AC, Wi-Fi, Food, Laundry'),
(4, 'Four Sharing', 4900.00, 4, 4, 0, 1, 'Semi-furnished', 'Affordable four-sharing dorm for students.', 'Wi-Fi, Food, CCTV'),
(5, 'Single Sharing', 15500.00, 1, 1, 1, 1, 'Furnished', 'Studio-style private room with lake view and coworking access.', 'AC, Wi-Fi, Gym, Attached Bathroom'),
(5, 'Double Sharing', 11500.00, 2, 2, 1, 1, 'Furnished', 'Modern twin-sharing co-living room.', 'AC, Wi-Fi, Gym, Laundry'),
(6, 'Double Sharing', 9200.00, 2, 2, 1, 1, 'Furnished', 'Co-living twin room with high-speed Wi-Fi and housekeeping.', 'AC, Wi-Fi, Gym, Laundry'),
(6, 'Single Sharing', 13500.00, 1, 1, 1, 1, 'Furnished', 'Private executive room for professionals & students.', 'AC, Wi-Fi, Gym, Attached Bathroom'),
(7, 'Double Sharing', 5800.00, 2, 2, 0, 1, 'Furnished', 'Clean twin-sharing room close to MIT Pune.', 'Wi-Fi, Food, Parking'),
(7, 'Triple Sharing', 4700.00, 3, 3, 0, 1, 'Semi-furnished', 'Economical triple room with mess included.', 'Wi-Fi, Food, Parking'),
(8, 'Double Sharing', 5200.00, 2, 2, 1, 1, 'Furnished', 'Sunlit AC room with study desks.', 'AC, Wi-Fi, Food, Security'),
(9, 'Double Sharing', 8400.00, 2, 2, 1, 1, 'Furnished', 'Tech-ready twin room near HITEC City.', 'AC, Wi-Fi, Gym, Parking'),
(10, 'Double Sharing', 6400.00, 2, 2, 1, 1, 'Furnished', 'AC twin room walking distance to Anna University.', 'AC, Wi-Fi, Food, Laundry'),
(11, 'Triple Sharing', 4800.00, 3, 3, 0, 1, 'Semi-furnished', 'Budget room in Aliganj.', 'Wi-Fi, Food');

-- Hostel Images (high-quality Unsplash hostel/bedroom photos)
INSERT INTO `hostel_images` (`hostel_id`, `image_path`, `is_primary`) VALUES
(1, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900&q=80', 1),
(1, 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=900&q=80', 0),
(1, 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=900&q=80', 0),
(2, 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=900&q=80', 1),
(2, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&q=80', 0),
(3, 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=900&q=80', 1),
(3, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=80', 0),
(4, 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=900&q=80', 1),
(4, 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=900&q=80', 0),
(5, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=80', 1),
(5, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&q=80', 0),
(6, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&q=80', 1),
(6, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900&q=80', 0),
(7, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=80', 1),
(8, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=900&q=80', 1),
(9, 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=900&q=80', 1),
(10, 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=900&q=80', 1),
(11, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900&q=80', 1);

-- Hostel Facilities mapping
INSERT INTO `hostel_facilities` (`hostel_id`, `facility_id`) VALUES
(1,1),(1,2),(1,3),(1,4),(1,7),(1,8),(1,9),
(2,1),(2,2),(2,3),(2,4),(2,7),(2,8),(2,9),
(3,1),(3,2),(3,3),(3,7),(3,8),(3,9),
(4,1),(4,2),(4,3),(4,4),(4,7),(4,8),
(5,1),(5,2),(5,4),(5,5),(5,6),(5,7),(5,8),(5,9),
(6,1),(6,2),(6,3),(6,4),(6,5),(6,6),(6,7),(6,8),(6,9),
(7,2),(7,3),(7,6),(7,7),(7,8),(7,9),
(8,1),(8,2),(8,3),(8,7),(8,8),(8,9),
(9,1),(9,2),(9,4),(9,5),(9,6),(9,7),(9,8),(9,9),
(10,1),(10,2),(10,3),(10,4),(10,7),(10,8),(10,9),
(11,2),(11,3),(11,7);

-- Sample Bookings
INSERT INTO `bookings` (`id`, `user_id`, `hostel_id`, `room_id`, `check_in`, `number_of_beds`, `special_requirements`, `contact_phone`, `booking_status`) VALUES
(1, 2, 1, 1, '2026-12-01', 1, 'Prefer upper floor room near study lounge.', '9800000002', 'approved'),
(2, 3, 2, 4, '2026-12-05', 1, 'Vegetarian meals only.', '9800000003', 'pending'),
(3, 4, 6, 12, '2026-12-10', 1, 'Need high-speed Wi-Fi desk for remote work.', '9800000004', 'approved');

-- Sample Favorites
INSERT INTO `favorites` (`user_id`, `hostel_id`) VALUES
(2, 1),
(2, 3),
(3, 2),
(4, 5),
(4, 6);

-- Sample Reviews (from users with approved bookings + demo seed)
INSERT INTO `reviews` (`user_id`, `hostel_id`, `rating`, `review_text`) VALUES
(2, 1, 5, 'Clean rooms, fast Wi-Fi, and the food actually feels like home. Super close to Gomti Nagar coaching centres!'),
(4, 6, 5, 'Best co-living space in Koramangala! Great community of students and young professionals.');

-- Sample Notifications
INSERT INTO `notifications` (`user_id`, `title`, `message`, `is_read`) VALUES
(2, 'Booking Approved', 'Your booking request at Gomti Scholar Residency has been approved by the owner.', 0),
(3, 'Booking Submitted', 'Your booking request at Avadh Girls Haven is awaiting owner confirmation.', 0),
(5, 'New Booking Request', 'Priya Verma requested 1 bed in Double Sharing at Avadh Girls Haven.', 0),
(1, 'Pending Hostel Approval', 'Aliganj Study Hub in Lucknow is awaiting admin review.', 0);

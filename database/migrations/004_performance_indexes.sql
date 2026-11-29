-- HostelSaathi – Phase 7 Database Optimization Migration
-- File: database/migrations/004_performance_indexes.sql
-- MySQL 8.0 compatible idempotent index creation

DROP PROCEDURE IF EXISTS hs_add_index_if_missing;
DELIMITER $$
CREATE PROCEDURE hs_add_index_if_missing(
    IN tbl VARCHAR(64),
    IN idx VARCHAR(64),
    IN idx_def VARCHAR(255)
)
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.statistics
        WHERE table_schema = DATABASE()
          AND table_name = tbl
          AND index_name = idx
    ) THEN
        SET @ddl = CONCAT('ALTER TABLE `', tbl, '` ADD ', idx_def);
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$
DELIMITER ;

-- Composite indexes for hostel search & listing
CALL hs_add_index_if_missing('hostels', 'idx_hostels_status_featured', 'INDEX idx_hostels_status_featured (approval_status, is_featured, created_at)');
CALL hs_add_index_if_missing('hostels', 'idx_hostels_city_status', 'INDEX idx_hostels_city_status (city, approval_status)');
CALL hs_add_index_if_missing('hostels', 'idx_hostels_status_rent', 'INDEX idx_hostels_status_rent (approval_status, monthly_rent)');
CALL hs_add_index_if_missing('hostels', 'idx_hostels_fulltext', 'FULLTEXT INDEX idx_hostels_fulltext (hostel_name, city, locality, nearby_college)');

-- Composite indexes for bookings
CALL hs_add_index_if_missing('bookings', 'idx_bookings_user_status', 'INDEX idx_bookings_user_status (user_id, booking_status)');
CALL hs_add_index_if_missing('bookings', 'idx_bookings_room_status', 'INDEX idx_bookings_room_status (room_id, booking_status)');
CALL hs_add_index_if_missing('bookings', 'idx_bookings_payment_status', 'INDEX idx_bookings_payment_status (payment_status)');
CALL hs_add_index_if_missing('bookings', 'idx_bookings_created', 'INDEX idx_bookings_created (created_at)');

-- Payments composite index
CALL hs_add_index_if_missing('payments', 'idx_payments_status_created', 'INDEX idx_payments_status_created (payment_status, created_at)');

-- Notifications composite index
CALL hs_add_index_if_missing('notifications', 'idx_notifications_user_type', 'INDEX idx_notifications_user_type (user_id, notification_type, is_read)');

-- Reviews indexes
CALL hs_add_index_if_missing('reviews', 'idx_reviews_hostel_rating', 'INDEX idx_reviews_hostel_rating (hostel_id, rating)');
CALL hs_add_index_if_missing('reviews', 'idx_reviews_user', 'INDEX idx_reviews_user (user_id)');

-- Hostel facilities & images indexes
CALL hs_add_index_if_missing('hostel_facilities', 'idx_hf_facility', 'INDEX idx_hf_facility (facility_id)');
CALL hs_add_index_if_missing('hostel_images', 'idx_hi_hostel_primary', 'INDEX idx_hi_hostel_primary (hostel_id, is_primary)');

-- Favorites index
CALL hs_add_index_if_missing('favorites', 'idx_favorites_user_hostel', 'INDEX idx_favorites_user_hostel (user_id, hostel_id)');

-- Rooms availability indexes
CALL hs_add_index_if_missing('rooms', 'idx_rooms_hostel_beds', 'INDEX idx_rooms_hostel_beds (hostel_id, available_beds)');
CALL hs_add_index_if_missing('rooms', 'idx_rooms_hostel_type_beds', 'INDEX idx_rooms_hostel_type_beds (hostel_id, room_type, available_beds)');

DROP PROCEDURE IF EXISTS hs_add_index_if_missing;

-- Update optimizer statistics
ANALYZE TABLE hostels, bookings, rooms, payments, notifications, reviews, hostel_images, hostel_facilities;

-- Per-room visibility toggle. Hidden rooms retain their data and bookings.
ALTER TABLE `rooms`
  ADD COLUMN `is_available` TINYINT(1) NOT NULL DEFAULT 1 AFTER `is_archived`;

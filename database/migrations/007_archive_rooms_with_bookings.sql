-- Retain room and booking records while hiding rooms removed by their owner.
ALTER TABLE `rooms`
  ADD COLUMN `is_archived` TINYINT(1) NOT NULL DEFAULT 0 AFTER `is_published`;

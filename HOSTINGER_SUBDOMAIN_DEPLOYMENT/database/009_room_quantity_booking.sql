-- Store room quantity separately from the legacy people/bed count.
ALTER TABLE bookings
  ADD COLUMN number_of_rooms INT UNSIGNED NOT NULL DEFAULT 1 AFTER number_of_beds,
  ADD COLUMN inventory_reserved TINYINT(1) NOT NULL DEFAULT 0 AFTER number_of_rooms;

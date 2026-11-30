ALTER TABLE `hostels`
  ADD COLUMN `property_type` VARCHAR(20) NOT NULL DEFAULT 'hostel' AFTER `contact_phone`,
  ADD COLUMN `contact_person_name` VARCHAR(120) DEFAULT NULL AFTER `property_type`,
  ADD COLUMN `alternate_contact_phone` VARCHAR(20) DEFAULT NULL AFTER `contact_person_name`,
  ADD COLUMN `contact_email` VARCHAR(160) DEFAULT NULL AFTER `alternate_contact_phone`,
  ADD COLUMN `country` VARCHAR(80) NOT NULL DEFAULT 'India' AFTER `contact_email`,
  ADD COLUMN `state` VARCHAR(80) NOT NULL DEFAULT '' AFTER `country`,
  ADD COLUMN `nearby_landmark` VARCHAR(180) DEFAULT NULL AFTER `state`;

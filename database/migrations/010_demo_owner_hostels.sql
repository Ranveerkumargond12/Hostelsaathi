-- Publish ten clearly labeled demo hostels for the hard-coded Rajesh owner account.
-- Safe to re-run: existing listings, photos, and room types are left untouched.

INSERT INTO hostels (
  owner_id, hostel_name, slug, city, locality, address, description,
  gender_type, monthly_rent, contact_phone, contact_person_name, contact_email,
  country, state, nearby_landmark, nearby_college, distance_from_college,
  nearby_transport, hostel_rules, approval_status, availability, is_featured
)
SELECT u.id, seed.hostel_name, seed.slug, seed.city, seed.locality, seed.address,
       seed.description, seed.gender_type, seed.monthly_rent, u.phone,
       u.full_name, u.email, 'India', seed.state, seed.landmark,
       seed.college, seed.college_distance, seed.transport, seed.rules,
       'approved', 1, 0
FROM users AS u
JOIN (
  SELECT 'Aravali Scholars House' AS hostel_name, 'demo-aravali-scholars-house-delhi' AS slug, 'Delhi' AS city, 'Kamla Nagar' AS locality, '18B, Kamla Nagar, Delhi 110007' AS address, '[Demo Listing] Student-friendly stay near Delhi University with study desks, Wi-Fi, and common dining.' AS description, 'boys' AS gender_type, 7200.00 AS monthly_rent, 'Delhi' AS state, 'Kamla Nagar Market' AS landmark, 'Delhi University North Campus' AS college, '900 m' AS college_distance, 'Vishwavidyalaya Metro Station' AS transport, 'Keep common areas tidy. Quiet hours begin at 10 PM.' AS rules
  UNION ALL SELECT 'Namma Tech Living', 'demo-namma-tech-living-bengaluru', 'Bengaluru', 'Koramangala', '41, 5th Block, Koramangala, Bengaluru 560095', '[Demo Listing] Co-living rooms for students and early-career professionals, with Wi-Fi and a shared study lounge.', 'co-living', 8800.00, 'Karnataka', 'Forum Mall', 'Christ University', '1.5 km', 'Koramangala Bus Stop', 'No smoking indoors. Keep noise low after 10 PM.'
  UNION ALL SELECT 'Powai Campus Corner', 'demo-powai-campus-corner-mumbai', 'Mumbai', 'Powai', 'B-12, Saki Vihar Road, Powai, Mumbai 400072', '[Demo Listing] Furnished co-living accommodation close to campuses and business parks, with housekeeping and security.', 'co-living', 11200.00, 'Maharashtra', 'Powai Lake', 'IIT Bombay', '2.0 km', 'Powai Plaza Bus Stop', 'Register guests at reception. Shared kitchen closes at 11 PM.'
  UNION ALL SELECT 'Deccan Student Stay', 'demo-deccan-student-stay-pune', 'Pune', 'Shivajinagar', '7, FC Road, Shivajinagar, Pune 411005', '[Demo Listing] Affordable student hostel with furnished rooms, Wi-Fi, and a quiet reading area.', 'boys', 6100.00, 'Maharashtra', 'Deccan Gymkhana', 'Fergusson College', '700 m', 'Deccan Bus Depot', 'No loud music after 10 PM. Keep the study room clean.'
  UNION ALL SELECT 'Pink City Learners PG', 'demo-pink-city-learners-jaipur', 'Jaipur', 'Malviya Nagar', 'C-24, Malviya Nagar, Jaipur 302017', '[Demo Listing] Girls PG with furnished rooms, meal service, CCTV, and access to local colleges.', 'girls', 5700.00, 'Rajasthan', 'Gaurav Tower', 'MNIT Jaipur', '1.1 km', 'Gaurav Tower Bus Stop', 'Entry after 10 PM must be informed to the warden.'
  UNION ALL SELECT 'Hitech Study Residency', 'demo-hitech-study-residency-hyderabad', 'Hyderabad', 'Madhapur', '12, Ayyappa Society, Madhapur, Hyderabad 500081', '[Demo Listing] Student accommodation with Wi-Fi, furnished rooms, and a dedicated study corner.', 'boys', 7600.00, 'Telangana', 'Madhapur Main Road', 'IIIT Hyderabad', '3.0 km', 'Madhapur Metro Station', 'No smoking in rooms. Quiet hours begin at 10 PM.'
  UNION ALL SELECT 'Marina Scholars House', 'demo-marina-scholars-house-chennai', 'Chennai', 'Guindy', '25, Race Course Road, Guindy, Chennai 600032', '[Demo Listing] Co-living stay with furnished rooms, meal options, and convenient campus transport.', 'co-living', 6800.00, 'Tamil Nadu', 'Guindy National Park', 'Anna University', '1.0 km', 'Guindy Railway Station', 'Follow mess timings. Keep shared spaces clean.'
  UNION ALL SELECT 'Gomti Student Nivas', 'demo-gomti-student-nivas-lucknow', 'Lucknow', 'Gomti Nagar', '5/18, Vibhuti Khand, Gomti Nagar, Lucknow 226010', '[Demo Listing] Comfortable student hostel with Wi-Fi, study desks, and meal service near colleges.', 'boys', 5400.00, 'Uttar Pradesh', 'Vibhuti Khand Bus Stop', 'BBD University', '2.5 km', 'Indira Nagar Metro Station', 'Visitors must check in at the front desk. Quiet hours begin at 10 PM.'
  UNION ALL SELECT 'Sabarmati Campus Living', 'demo-sabarmati-campus-living-ahmedabad', 'Ahmedabad', 'Navrangpura', '16, Commerce Six Roads, Navrangpura, Ahmedabad 380009', '[Demo Listing] Co-living rooms with furnishings, Wi-Fi, and shared dining for students and professionals.', 'co-living', 6300.00, 'Gujarat', 'Commerce Six Roads', 'Gujarat University', '1.0 km', 'Commerce Six Roads Bus Stop', 'No smoking indoors. Maintain quiet after 10 PM.'
  UNION ALL SELECT 'Salt Lake Student Home', 'demo-salt-lake-student-home-kolkata', 'Kolkata', 'Salt Lake Sector V', 'AE-18, Salt Lake Sector V, Kolkata 700091', '[Demo Listing] Girls student accommodation with furnished rooms, security, Wi-Fi, and meal service.', 'girls', 6500.00, 'West Bengal', 'College More', 'Amity University Kolkata', '2.2 km', 'College More Bus Stop', 'Register visitors with the caretaker. Quiet hours begin at 10 PM.'
) AS seed ON u.email = 'rajesh.owner@example.com' AND u.role = 'owner'
WHERE NOT EXISTS (SELECT 1 FROM hostels existing WHERE existing.slug = seed.slug);

INSERT INTO hostel_images (hostel_id, image_path, is_primary)
SELECT h.id, seed.image_path, 1
FROM hostels h
JOIN (
  SELECT 'demo-aravali-scholars-house-delhi' AS slug, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900&q=80' AS image_path
  UNION ALL SELECT 'demo-namma-tech-living-bengaluru', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=80'
  UNION ALL SELECT 'demo-powai-campus-corner-mumbai', 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&q=80'
  UNION ALL SELECT 'demo-deccan-student-stay-pune', 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=900&q=80'
  UNION ALL SELECT 'demo-pink-city-learners-jaipur', 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=900&q=80'
  UNION ALL SELECT 'demo-hitech-study-residency-hyderabad', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=80'
  UNION ALL SELECT 'demo-marina-scholars-house-chennai', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=900&q=80'
  UNION ALL SELECT 'demo-gomti-student-nivas-lucknow', 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=900&q=80'
  UNION ALL SELECT 'demo-sabarmati-campus-living-ahmedabad', 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=900&q=80'
  UNION ALL SELECT 'demo-salt-lake-student-home-kolkata', 'https://images.unsplash.com/photo-1564078516393-cf04bd966897?w=900&q=80'
) AS seed ON h.slug = seed.slug
WHERE NOT EXISTS (SELECT 1 FROM hostel_images hi WHERE hi.hostel_id = h.id AND hi.image_path = seed.image_path);

INSERT INTO hostel_facilities (hostel_id, facility_id)
SELECT h.id, f.id
FROM hostels h
JOIN facilities f ON f.facility_name IN ('Wi-Fi', 'Food', 'Security')
WHERE h.slug IN (
  'demo-aravali-scholars-house-delhi', 'demo-namma-tech-living-bengaluru',
  'demo-powai-campus-corner-mumbai', 'demo-deccan-student-stay-pune',
  'demo-pink-city-learners-jaipur', 'demo-hitech-study-residency-hyderabad',
  'demo-marina-scholars-house-chennai', 'demo-gomti-student-nivas-lucknow',
  'demo-sabarmati-campus-living-ahmedabad', 'demo-salt-lake-student-home-kolkata'
)
  AND NOT EXISTS (
    SELECT 1 FROM hostel_facilities existing
    WHERE existing.hostel_id = h.id AND existing.facility_id = f.id
  );

INSERT INTO rooms (
  hostel_id, room_type, price, capacity, available_beds, is_ac,
  attached_bathroom, furnishing, description, facilities,
  is_published, is_archived, is_available
)
SELECT h.id, 'Double Sharing', seed.price, 2, 2, seed.is_ac, 1,
       'Furnished', '[Demo Listing] Furnished double-sharing room with storage and a study desk.',
       'Wi-Fi, Study Desk, Wardrobe, Food', 1, 0, 1
FROM hostels h
JOIN (
  SELECT 'demo-aravali-scholars-house-delhi' AS slug, 7200.00 AS price, 0 AS is_ac
  UNION ALL SELECT 'demo-namma-tech-living-bengaluru', 8800.00, 1
  UNION ALL SELECT 'demo-powai-campus-corner-mumbai', 11200.00, 1
  UNION ALL SELECT 'demo-deccan-student-stay-pune', 6100.00, 0
  UNION ALL SELECT 'demo-pink-city-learners-jaipur', 5700.00, 1
  UNION ALL SELECT 'demo-hitech-study-residency-hyderabad', 7600.00, 0
  UNION ALL SELECT 'demo-marina-scholars-house-chennai', 6800.00, 1
  UNION ALL SELECT 'demo-gomti-student-nivas-lucknow', 5400.00, 0
  UNION ALL SELECT 'demo-sabarmati-campus-living-ahmedabad', 6300.00, 1
  UNION ALL SELECT 'demo-salt-lake-student-home-kolkata', 6500.00, 1
) AS seed ON h.slug = seed.slug
WHERE NOT EXISTS (
  SELECT 1 FROM rooms existing
  WHERE existing.hostel_id = h.id AND existing.room_type = 'Double Sharing'
);

INSERT INTO room_images (room_id, image_path, is_primary)
SELECT r.id, seed.image_path, 1
FROM rooms r
JOIN hostels h ON h.id = r.hostel_id
JOIN (
  SELECT 'demo-aravali-scholars-house-delhi' AS slug, 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=900&q=80' AS image_path
  UNION ALL SELECT 'demo-namma-tech-living-bengaluru', 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=900&q=80'
  UNION ALL SELECT 'demo-powai-campus-corner-mumbai', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=80'
  UNION ALL SELECT 'demo-deccan-student-stay-pune', 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=900&q=80'
  UNION ALL SELECT 'demo-pink-city-learners-jaipur', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=80'
  UNION ALL SELECT 'demo-hitech-study-residency-hyderabad', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=900&q=80'
  UNION ALL SELECT 'demo-marina-scholars-house-chennai', 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=900&q=80'
  UNION ALL SELECT 'demo-gomti-student-nivas-lucknow', 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=900&q=80'
  UNION ALL SELECT 'demo-sabarmati-campus-living-ahmedabad', 'https://images.unsplash.com/photo-1564078516393-cf04bd966897?w=900&q=80'
  UNION ALL SELECT 'demo-salt-lake-student-home-kolkata', 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900&q=80'
) AS seed ON h.slug = seed.slug AND r.room_type = 'Double Sharing'
WHERE NOT EXISTS (SELECT 1 FROM room_images ri WHERE ri.room_id = r.id AND ri.image_path = seed.image_path);

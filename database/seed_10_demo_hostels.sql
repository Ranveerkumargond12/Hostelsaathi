-- HostelSaathi: Safe 10 Approved Demo Hostels Seed (Non-destructive)
-- Run in Hostinger phpMyAdmin (SQL tab) or local Docker MySQL.

SET @demo_owner_id := COALESCE(
  (SELECT id FROM users WHERE role = 'owner' ORDER BY id ASC LIMIT 1),
  (SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1),
  1
);

INSERT IGNORE INTO `hostels` (`id`, `owner_id`, `hostel_name`, `slug`, `city`, `locality`, `address`, `description`, `gender_type`, `monthly_rent`, `contact_phone`, `nearby_college`, `distance_from_college`, `nearby_transport`, `hostel_rules`, `latitude`, `longitude`, `approval_status`, `availability`, `is_featured`) VALUES
(1, @demo_owner_id, 'Gomti Scholar Residency', 'gomti-scholar-residency-lucknow', 'Lucknow', 'Gomti Nagar', 'Plot 14, Vibhuti Khand, Gomti Nagar, Lucknow 226010', 'Modern student-friendly boys hostel with high-speed Wi-Fi, homestyle North Indian meals, study lounge, and 24/7 power backup near major coaching hubs.', 'boys', 5500.00, '9800000005', 'Lucknow University & IIM Lucknow', '1.2 km', 'Vibhuti Khand Bus Stop (200m), Indira Nagar Metro (1.5 km)', 'No smoking inside rooms. Entry before 10:30 PM. Visitors allowed in common lounge only.', 26.8620000, 81.0020000, 'approved', 1, 1),
(2, @demo_owner_id, 'Avadh Girls Haven', 'avadh-girls-haven-lucknow', 'Lucknow', 'Hazratganj', '22 Jopling Road, Hazratganj, Lucknow 226001', 'Safe and comfortable girls hostel featuring biometric entry, CCTV surveillance, nutritious 3-time meals, and airy rooms.', 'girls', 6200.00, '9800000005', 'IT College & Isabella Thoburn College', '600 m', 'Hazratganj Metro Station (400m)', 'Biometric check-in mandatory. Quiet study hours after 10 PM.', 26.8505000, 80.9499000, 'approved', 1, 1),
(3, @demo_owner_id, 'North Campus Nest', 'north-campus-nest-delhi', 'Delhi', 'Mukherjee Nagar', 'B-42, Outram Lane, Mukherjee Nagar, Delhi 110009', 'Purpose-built student accommodation steps away from Delhi University North Campus and UPSC coaching centres.', 'boys', 7800.00, '9800000005', 'Delhi University North Campus', '800 m', 'GTB Nagar Metro Station (500m)', 'ID card required at gate. No loud music after 11 PM.', 28.7041000, 77.2090000, 'approved', 1, 1),
(4, @demo_owner_id, 'Saraswati Girls PG & Hostel', 'saraswati-girls-pg-delhi', 'Delhi', 'Laxmi Nagar', 'F-18, Vikas Marg, Laxmi Nagar, Delhi 110092', 'Affordable girls hostel with attached washrooms, RO drinking water, laundry service, and metro connectivity.', 'girls', 6800.00, '9800000006', 'IP University East Campus', '1.4 km', 'Laxmi Nagar Metro Station (250m)', '24/7 female warden on duty. Gate closes at 10:30 PM.', 28.6304000, 77.2773000, 'approved', 1, 0),
(5, @demo_owner_id, 'Powai Lakeview Co-Living', 'powai-lakeview-coliving-mumbai', 'Mumbai', 'Powai', 'Hiranandani Gardens, Powai, Mumbai 400076', 'Premium co-living space for students and young tech professionals with coworking lounge, gym, and high-speed fiber.', 'co-living', 11500.00, '9800000006', 'IIT Bombay', '1.1 km', 'Powai Plaza Bus Stop (300m), Saki Naka Metro (3.2 km)', 'Respect quiet hours. Common kitchen must be cleaned after use.', 19.1197000, 72.9051000, 'approved', 1, 1),
(6, @demo_owner_id, 'Koramangala Tech Stay', 'koramangala-tech-stay-bengaluru', 'Bengaluru', 'Koramangala 4th Block', '80 Feet Road, Koramangala 4th Block, Bengaluru 560034', 'Vibrant co-living hostel designed for Christ University students and startup professionals with rooftop cafe and laundry.', 'co-living', 9200.00, '9800000005', 'Christ University & Jyoti Nivas College', '1.5 km', 'Sony Signal Bus Stop (150m)', 'Smart keycard access. Guests allowed till 9 PM in lounge.', 12.9352000, 77.6245000, 'approved', 1, 1),
(7, @demo_owner_id, 'Kothrud Vidyarthi Bhavan', 'kothrud-vidyarthi-bhavan-pune', 'Pune', 'Kothrud', 'Paud Road, Near MIT College, Kothrud, Pune 411038', 'Peaceful boys hostel ideal for engineering and management students in Kothrud with home-cooked Maharashtrian thali.', 'boys', 5800.00, '9800000006', 'MIT World Peace University', '450 m', 'Vanaz Metro Station (700m)', 'Vehicle parking pass required. Study room open 24/7.', 18.5074000, 73.8077000, 'approved', 1, 0),
(8, @demo_owner_id, 'Pink City Scholar Home', 'pink-city-scholar-home-jaipur', 'Jaipur', 'Malviya Nagar', 'C-19, Gaurav Tower Marg, Malviya Nagar, Jaipur 302017', 'Clean, sunlit hostel with air-cooled and AC rooms, library corner, and quick access to MNIT Jaipur.', 'girls', 5200.00, '9800000005', 'MNIT Jaipur', '900 m', 'Gaurav Tower Bus Stop (200m)', 'Parents notified for late entry. Veg meals served.', 26.8549000, 75.8053000, 'approved', 1, 0),
(9, @demo_owner_id, 'Madhapur Cyber Co-Living', 'madhapur-cyber-coliving-hyderabad', 'Hyderabad', 'Madhapur', 'Ayyappa Society, 100 Feet Road, Madhapur, Hyderabad 500081', 'Contemporary co-living hostel near HITEC City with ergonomic study desks, gym, and 24/7 security.', 'co-living', 8400.00, '9800000006', 'IIIT Hyderabad & JNTU', '3.5 km', 'Durgam Cheruvu Metro (800m)', 'No smoking in rooms. Biometric entry.', 17.4483000, 78.3915000, 'approved', 1, 0),
(10, @demo_owner_id, 'Guindy Campus Residency', 'guindy-campus-residency-chennai', 'Chennai', 'Guindy', 'Sardar Patel Road, Guindy, Chennai 600032', 'Comfortable student hostel walking distance from Anna University and IIT Madras with South & North Indian mess.', 'boys', 6400.00, '9800000006', 'Anna University & IIT Madras', '700 m', 'Guindy Metro & Railway Station (900m)', 'Mess timings strictly followed. Quiet hours after 10:30 PM.', 13.0102000, 80.2357000, 'approved', 1, 0);

INSERT INTO `rooms` (`hostel_id`, `room_type`, `price`, `capacity`, `available_beds`, `is_ac`, `attached_bathroom`, `furnishing`, `description`, `facilities`) VALUES
(1, 'Double Sharing', 5500.00, 2, 2, 0, 1, 'Furnished', 'Spacious double-sharing room with study tables, wardrobes, and balcony.', 'Wi-Fi, Study Desk, Wardrobe, Fan'),
(1, 'Single Sharing', 8500.00, 1, 1, 1, 1, 'Furnished', 'Private AC room with attached bathroom and ergonomic study setup.', 'AC, Wi-Fi, Attached Bathroom, Study Desk'),
(2, 'Double Sharing', 6200.00, 2, 2, 1, 1, 'Furnished', 'Bright AC double room with full-length mirror and storage.', 'AC, Wi-Fi, Attached Bathroom, Food'),
(3, 'Double Sharing', 7800.00, 2, 2, 1, 1, 'Furnished', 'Quiet study-focused double room near DU North Campus.', 'AC, Wi-Fi, Food, Study Desk'),
(4, 'Double Sharing', 6800.00, 2, 2, 1, 1, 'Furnished', 'Comfortable AC room with 3 meals included.', 'AC, Wi-Fi, Food, Laundry'),
(5, 'Double Sharing', 11500.00, 2, 2, 1, 1, 'Furnished', 'Modern twin-sharing co-living room.', 'AC, Wi-Fi, Gym, Laundry'),
(6, 'Double Sharing', 9200.00, 2, 2, 1, 1, 'Furnished', 'Co-living twin room with high-speed Wi-Fi and housekeeping.', 'AC, Wi-Fi, Gym, Laundry'),
(7, 'Double Sharing', 5800.00, 2, 2, 0, 1, 'Furnished', 'Clean twin-sharing room close to MIT Pune.', 'Wi-Fi, Food, Parking'),
(8, 'Double Sharing', 5200.00, 2, 2, 1, 1, 'Furnished', 'Sunlit AC room with study desks.', 'AC, Wi-Fi, Food, Security'),
(9, 'Double Sharing', 8400.00, 2, 2, 1, 1, 'Furnished', 'Tech-ready twin room near HITEC City.', 'AC, Wi-Fi, Gym, Parking'),
(10, 'Double Sharing', 6400.00, 2, 2, 1, 1, 'Furnished', 'AC twin room walking distance to Anna University.', 'AC, Wi-Fi, Food, Laundry');

INSERT INTO `hostel_images` (`hostel_id`, `image_path`, `is_primary`) VALUES
(1, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900&q=80', 1),
(2, 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=900&q=80', 1),
(3, 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=900&q=80', 1),
(4, 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=900&q=80', 1),
(5, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=80', 1),
(6, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&q=80', 1),
(7, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=80', 1),
(8, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=900&q=80', 1),
(9, 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=900&q=80', 1),
(10, 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=900&q=80', 1);

INSERT IGNORE INTO `hostel_facilities` (`hostel_id`, `facility_id`) VALUES
(1,1),(1,2),(1,3),(1,4),(1,7),(1,8),(1,9),
(2,1),(2,2),(2,3),(2,4),(2,7),(2,8),(2,9),
(3,1),(3,2),(3,3),(3,7),(3,8),(3,9),
(4,1),(4,2),(4,3),(4,4),(4,7),(4,8),
(5,1),(5,2),(5,4),(5,5),(5,6),(5,7),(5,8),(5,9),
(6,1),(6,2),(6,3),(6,4),(6,5),(6,6),(6,7),(6,8),(6,9),
(7,2),(7,3),(7,6),(7,7),(7,8),(7,9),
(8,1),(8,2),(8,3),(8,7),(8,8),(8,9),
(9,1),(9,2),(9,4),(9,5),(9,6),(9,7),(9,8),(9,9),
(10,1),(10,2),(10,3),(10,4),(10,7),(10,8),(10,9);

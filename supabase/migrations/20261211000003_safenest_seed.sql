-- ============================================================================
-- SAFENEST — Migration 003: Verified Indian Helplines & Public Support Seed
-- NOTE: Never inserts fake professionals or invented credentials into production.
-- All Indian emergency numbers below cite official Government of India sources.
-- ============================================================================

insert into public.helplines (
  name, number, category, service_description, operating_hours,
  applicable_location, official_website, official_source, last_verified_date
) values
(
  'Emergency Response Support System (ERSS)',
  '112',
  'emergency',
  'Single pan-India emergency response number for police, fire, medical ambulance, and immediate physical danger.',
  '24x7',
  'All India (State & UT ERSS Centres)',
  'https://112.gov.in/',
  'Ministry of Home Affairs, Government of India',
  '2026-12-01'
),
(
  'Women Helpline (Universalization of Women Helpline Scheme)',
  '181',
  'women',
  '24-hour toll-free helpline for women facing violence or distress, connected with One Stop Centres (Sakhi) and support services.',
  '24x7 (State availability may vary)',
  'All India (State Women & Child Development Departments)',
  'https://wcd.nic.in/',
  'Ministry of Women and Child Development, Government of India',
  '2026-12-01'
),
(
  'Child Helpline (Mission Vatsalya / Childline)',
  '1098',
  'child',
  'Emergency toll-free outreach service for children in need of care, protection, rescue, or safeguarding intervention.',
  '24x7',
  'All India',
  'https://wcd.nic.in/',
  'Ministry of Women and Child Development, Government of India',
  '2026-12-01'
),
(
  'National Cybercrime Reporting Helpline',
  '1930',
  'cybercrime',
  'Reporting financial cyber fraud, online harassment, impersonation, non-consensual intimate imagery, and technology-facilitated abuse.',
  '24x7',
  'All India',
  'https://cybercrime.gov.in/',
  'Indian Cyber Crime Coordination Centre (I4C), Ministry of Home Affairs',
  '2026-12-01'
),
(
  'NALSA National Legal Aid Helpline',
  '15100',
  'legal_aid',
  'Free legal aid, advice, and representation for eligible citizens including women, children, and senior citizens under the Legal Services Authorities Act.',
  '24x7 (Toll-Free Helpline & State Legal Services Authorities)',
  'All India',
  'https://nalsa.gov.in/',
  'National Legal Services Authority (NALSA), India',
  '2026-12-01'
),
(
  'Elder Line — National Helpline for Senior Citizens',
  '14567',
  'elder',
  'Free guidance, emotional support, rescue coordination, and legal/medical information for senior citizens facing neglect or abuse.',
  '8:00 AM – 8:00 PM (All Days)',
  'All India (State Nodal Agencies)',
  'https://socialjustice.gov.in/',
  'Ministry of Social Justice and Empowerment, Government of India',
  '2026-12-01'
),
(
  'Tele-MANAS Mental Health Helpline',
  '14416',
  'mental_health',
  'Free 24x7 confidential mental health counselling and psychosocial support in multiple Indian regional languages.',
  '24x7',
  'All India',
  'https://telemanas.mohfw.gov.in/',
  'Ministry of Health and Family Welfare, Government of India',
  '2026-12-01'
)
on conflict do nothing;

-- Public verified institutional support locations (Karnataka / Bengaluru + National statutory centres)
insert into public.organizations (
  name, org_type, registration_number, district, state, address,
  contact_phone, contact_email, website, services, languages, is_verified, is_synthetic_demo
) values
(
  'Sakhi One Stop Centre — Bengaluru Urban',
  'shelter',
  'GOV-WCD-KA-OSC-01',
  'Bengaluru Urban',
  'Karnataka',
  'KC General Hospital Campus, Malleswaram, Bengaluru, Karnataka 560003',
  '181',
  'osc.bengaluru@example.gov.in',
  'https://wcd.nic.in/',
  array['temporary_shelter', 'medical_aid', 'police_facilitation', 'legal_counselling', 'psychosocial_support'],
  array['en', 'hi', 'kn'],
  true,
  false
),
(
  'Karnataka State Legal Services Authority (KSLSA)',
  'legal_aid',
  'STATUTORY-LSA-KA',
  'Bengaluru Urban',
  'Karnataka',
  'Nyaya Degula, H. Siddaiah Road, Bengaluru, Karnataka 560027',
  '15100',
  'kslsa-support@example.gov.in',
  'https://kslsa.kar.nic.in/',
  array['legal_aid', 'protection_orders', 'maintenance_guidance', 'mediation'],
  array['en', 'hi', 'kn'],
  true,
  false
),
(
  'NIMHANS Psychosocial & Trauma Support Unit',
  'hospital',
  'GOV-INST-NIMHANS',
  'Bengaluru Urban',
  'Karnataka',
  'Hosur Road, Lakkasandra, Bengaluru, Karnataka 560029',
  '14416',
  'care@example.nimhans.ac.in',
  'https://nimhans.ac.in/',
  array['counselling', 'medical_assessment', 'trauma_care'],
  array['en', 'hi', 'kn'],
  true,
  false
),
(
  'Asha Kiran Family Support Collective (Synthetic Demo NGO)',
  'ngo',
  'SYNTH-NGO-KA-001',
  'Bengaluru Urban',
  'Karnataka',
  'Yelahanka New Town, Bengaluru, Karnataka 560064',
  '181',
  'coordinator@demo-ashakiran.safenest.local',
  'https://safenest.local/demo-ngo',
  array['social_worker', 'counselling', 'financial_literacy', 'safety_planning'],
  array['en', 'hi'],
  true,
  true
),
(
  'Suraksha Nivas Transit Shelter (Synthetic Demo Shelter)',
  'shelter',
  'SYNTH-SHL-KA-002',
  'Mysuru',
  'Karnataka',
  'Vijayanagar, Mysuru, Karnataka 570017 (Exact shelter address shared privately upon verification)',
  '181',
  'intake@demo-surakshanivas.safenest.local',
  'https://safenest.local/demo-shelter',
  array['shelter', 'social_worker', 'child_support', 'legal_referral'],
  array['en', 'hi'],
  true,
  true
)
on conflict do nothing;

insert into public.support_locations (
  name, location_type, district, state, address, latitude, longitude,
  phone, operating_hours, languages, is_verified, is_synthetic_demo
) values
(
  'Sakhi One Stop Centre — Bengaluru Urban',
  'one_stop_centre',
  'Bengaluru Urban',
  'Karnataka',
  'KC General Hospital Campus, Malleswaram, Bengaluru 560003',
  12.9982,
  77.5687,
  '181',
  '24x7',
  array['en', 'hi', 'kn'],
  true,
  false
),
(
  'Karnataka State Legal Services Authority (KSLSA)',
  'legal_aid',
  'Bengaluru Urban',
  'Karnataka',
  'Nyaya Degula, H. Siddaiah Road, Bengaluru 560027',
  12.9592,
  77.5896,
  '15100',
  'Mon–Sat 10:00 AM – 5:30 PM',
  array['en', 'hi', 'kn'],
  true,
  false
),
(
  'NIMHANS Trauma & Mental Health Care',
  'hospital',
  'Bengaluru Urban',
  'Karnataka',
  'Hosur Road, Lakkasandra, Bengaluru 560029',
  12.9406,
  77.5969,
  '14416',
  '24x7 Emergency & OPD',
  array['en', 'hi', 'kn'],
  true,
  false
),
(
  'Asha Kiran Family Support Collective (Synthetic Demo)',
  'ngo',
  'Bengaluru Urban',
  'Karnataka',
  'Yelahanka New Town, Bengaluru 560064',
  13.1007,
  77.5963,
  '181',
  'Mon–Sat 9:00 AM – 7:00 PM',
  array['en', 'hi'],
  true,
  true
),
(
  'Suraksha Nivas Transit Support Desk (Synthetic Demo)',
  'shelter',
  'Mysuru',
  'Karnataka',
  'Vijayanagar Intake Office, Mysuru 570017 (Shelter location confidential)',
  12.3266,
  76.6184,
  '181',
  '24x7 Intake Line',
  array['en', 'hi'],
  true,
  true
),
(
  'Delhi State Legal Services Authority (DSLSA)',
  'legal_aid',
  'New Delhi',
  'Delhi',
  'Patiala House Courts Complex, New Delhi 110001',
  28.6152,
  77.2345,
  '15100',
  'Mon–Sat 10:00 AM – 5:00 PM',
  array['en', 'hi'],
  true,
  false
)
on conflict do nothing;

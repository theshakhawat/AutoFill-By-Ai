// Local realistic data generator. Works with no AI at all and fills any gaps the AI leaves.
(() => {
  const A = (self.__AFBA = self.__AFBA || {});
  if (A.fake) return;

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  const ascii = (s) =>
    String(s)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/ß/g, 'ss')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toLowerCase();

  // ---------- Names by cultural group ----------
  const NAMES = {
    bd: {
      male: ['Rahim', 'Karim', 'Tanvir', 'Arif', 'Sabbir', 'Mahmud', 'Rakib', 'Shakil', 'Nayeem', 'Fahim', 'Imran', 'Rifat', 'Sakib', 'Mehedi', 'Tamim', 'Rashed', 'Jahid', 'Habib', 'Asif', 'Sohel', 'Nasir', 'Ashraful', 'Mizanur', 'Ariful', 'Shafiq'],
      female: ['Fatema', 'Nusrat', 'Sadia', 'Tasnim', 'Farzana', 'Sumaiya', 'Jannatul', 'Mim', 'Riya', 'Sharmin', 'Nadia', 'Afroza', 'Lamia', 'Tahmina', 'Rumana', 'Maliha', 'Anika', 'Shirin', 'Israt', 'Rokeya'],
      last: ['Hossain', 'Rahman', 'Islam', 'Ahmed', 'Uddin', 'Khan', 'Chowdhury', 'Akter', 'Begum', 'Sarker', 'Mia', 'Hasan', 'Alam', 'Talukder', 'Mollah', 'Sheikh', 'Biswas', 'Karim', 'Haque', 'Roy']
    },
    in: {
      male: ['Aarav', 'Rahul', 'Rohit', 'Amit', 'Vikram', 'Arjun', 'Karan', 'Siddharth', 'Aditya', 'Nikhil', 'Rajesh', 'Suresh', 'Anil', 'Pranav', 'Varun', 'Manish', 'Deepak', 'Harsh'],
      female: ['Priya', 'Ananya', 'Pooja', 'Neha', 'Sneha', 'Kavya', 'Divya', 'Isha', 'Riya', 'Shreya', 'Aishwarya', 'Meera', 'Nisha', 'Anjali', 'Lakshmi', 'Swati'],
      last: ['Sharma', 'Verma', 'Gupta', 'Patel', 'Singh', 'Kumar', 'Reddy', 'Iyer', 'Nair', 'Mehta', 'Joshi', 'Agarwal', 'Rao', 'Das', 'Banerjee', 'Kapoor', 'Malhotra', 'Chopra']
    },
    pk: {
      male: ['Muhammad', 'Ali', 'Hamza', 'Usman', 'Bilal', 'Ahmed', 'Hassan', 'Faisal', 'Zain', 'Imran', 'Saad', 'Umar', 'Talha', 'Waqas', 'Adeel'],
      female: ['Ayesha', 'Fatima', 'Sana', 'Hira', 'Maryam', 'Zainab', 'Iqra', 'Mahnoor', 'Amna', 'Sidra', 'Rabia', 'Khadija'],
      last: ['Khan', 'Ahmed', 'Malik', 'Butt', 'Qureshi', 'Siddiqui', 'Chaudhry', 'Sheikh', 'Raza', 'Hussain', 'Iqbal', 'Mirza', 'Abbasi']
    },
    np: {
      male: ['Aayush', 'Bibek', 'Sandeep', 'Prakash', 'Roshan', 'Sujan', 'Nabin', 'Bikash', 'Ramesh', 'Kiran'],
      female: ['Sita', 'Gita', 'Sunita', 'Pooja', 'Anisha', 'Sarita', 'Asmita', 'Srijana', 'Rojina', 'Pratima'],
      last: ['Shrestha', 'Thapa', 'Gurung', 'Tamang', 'Adhikari', 'Karki', 'Rai', 'Magar', 'Poudel', 'Bhattarai', 'KC', 'Sharma']
    },
    lk: {
      male: ['Kasun', 'Nuwan', 'Chamara', 'Dinesh', 'Lahiru', 'Tharindu', 'Sanjaya', 'Ruwan', 'Isuru', 'Pradeep'],
      female: ['Nadeesha', 'Dilini', 'Chamodi', 'Sachini', 'Ishara', 'Hasini', 'Tharushi', 'Nimali', 'Kavindi'],
      last: ['Perera', 'Fernando', 'Silva', 'Jayasinghe', 'Bandara', 'Wickramasinghe', 'Dissanayake', 'Rathnayake', 'Gunawardena']
    },
    arab: {
      male: ['Mohammed', 'Ahmed', 'Omar', 'Khalid', 'Abdullah', 'Youssef', 'Hassan', 'Faisal', 'Saeed', 'Tariq', 'Hamad', 'Sultan', 'Majid', 'Nasser'],
      female: ['Fatima', 'Aisha', 'Mariam', 'Noura', 'Layla', 'Sara', 'Huda', 'Reem', 'Amal', 'Hessa', 'Lina', 'Dana'],
      last: ['Al Mansouri', 'Al Hashimi', 'Al Qahtani', 'Al Harbi', 'Al Otaibi', 'Al Shamsi', 'Haddad', 'Nasser', 'Al Zahrani', 'Al Marri', 'Al Sabah', 'Mahmoud', 'Hassan', 'Ibrahim']
    },
    west: {
      male: ['James', 'Michael', 'Daniel', 'Ethan', 'Benjamin', 'Lucas', 'Oliver', 'Noah', 'Ryan', 'Nathan', 'Christopher', 'Matthew', 'Andrew', 'Samuel', 'Liam', 'Jack'],
      female: ['Emily', 'Olivia', 'Sophia', 'Emma', 'Charlotte', 'Amelia', 'Hannah', 'Grace', 'Chloe', 'Madison', 'Abigail', 'Natalie', 'Lauren', 'Sarah', 'Jessica'],
      last: ['Smith', 'Johnson', 'Williams', 'Brown', 'Taylor', 'Anderson', 'Thomas', 'Walker', 'Harris', 'Clark', 'Mitchell', 'Carter', 'Bennett', 'Murphy', 'Cooper', 'Reed', 'Hughes', 'Parker']
    },
    de: {
      male: ['Lukas', 'Jonas', 'Felix', 'Maximilian', 'Leon', 'Paul', 'Tobias', 'Florian', 'Sebastian', 'Jan', 'Niklas', 'Stefan'],
      female: ['Anna', 'Lena', 'Laura', 'Julia', 'Sophie', 'Lea', 'Katharina', 'Hannah', 'Marie', 'Johanna', 'Sarah', 'Lisa'],
      last: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz', 'Hoffmann', 'Koch', 'Richter']
    },
    fr: {
      male: ['Lucas', 'Hugo', 'Louis', 'Gabriel', 'Arthur', 'Thomas', 'Nicolas', 'Julien', 'Antoine', 'Maxime', 'Pierre', 'Mathieu'],
      female: ['Camille', 'Léa', 'Manon', 'Chloé', 'Inès', 'Sarah', 'Juliette', 'Louise', 'Emma', 'Claire', 'Mathilde', 'Pauline'],
      last: ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Laurent', 'Lefebvre']
    },
    hisp: {
      male: ['Alejandro', 'Daniel', 'Pablo', 'Javier', 'Carlos', 'Diego', 'Miguel', 'Sergio', 'Adrián', 'Luis', 'José', 'Andrés'],
      female: ['Lucía', 'María', 'Paula', 'Sofía', 'Carmen', 'Laura', 'Valeria', 'Elena', 'Andrea', 'Isabel', 'Marta', 'Camila'],
      last: ['García', 'Martínez', 'López', 'Sánchez', 'González', 'Rodríguez', 'Fernández', 'Pérez', 'Gómez', 'Díaz', 'Moreno', 'Hernández']
    },
    it: {
      male: ['Marco', 'Luca', 'Matteo', 'Alessandro', 'Giuseppe', 'Francesco', 'Andrea', 'Lorenzo', 'Davide', 'Simone'],
      female: ['Giulia', 'Chiara', 'Francesca', 'Sara', 'Martina', 'Alessia', 'Valentina', 'Elisa', 'Federica', 'Sofia'],
      last: ['Rossi', 'Russo', 'Ferrari', 'Esposito', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco', 'Bruno', 'Conti']
    },
    br: {
      male: ['João', 'Pedro', 'Lucas', 'Gabriel', 'Mateus', 'Rafael', 'Gustavo', 'Felipe', 'Bruno', 'Thiago'],
      female: ['Ana', 'Beatriz', 'Mariana', 'Juliana', 'Larissa', 'Camila', 'Fernanda', 'Gabriela', 'Letícia', 'Amanda'],
      last: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Ferreira', 'Almeida', 'Carvalho', 'Ribeiro', 'Rocha']
    },
    nl: {
      male: ['Daan', 'Sem', 'Lars', 'Thijs', 'Bram', 'Jesse', 'Ruben', 'Tim', 'Sven', 'Bas'],
      female: ['Emma', 'Sanne', 'Lotte', 'Fleur', 'Anouk', 'Iris', 'Femke', 'Eva', 'Lisa', 'Noa'],
      last: ['de Jong', 'Jansen', 'de Vries', 'van den Berg', 'Bakker', 'Visser', 'Smit', 'Meijer', 'de Boer', 'Mulder']
    },
    tr: {
      male: ['Mehmet', 'Mustafa', 'Ahmet', 'Emre', 'Burak', 'Can', 'Murat', 'Kerem', 'Oğuz', 'Serkan'],
      female: ['Ayşe', 'Elif', 'Zeynep', 'Fatma', 'Merve', 'Esra', 'Selin', 'Büşra', 'Deniz', 'Ebru'],
      last: ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan']
    },
    malay: {
      male: ['Ahmad', 'Muhammad', 'Hafiz', 'Faizal', 'Amir', 'Izzat', 'Syafiq', 'Aiman', 'Haziq', 'Rizal'],
      female: ['Nur', 'Siti', 'Aisyah', 'Farah', 'Nadia', 'Aina', 'Syafiqah', 'Izzah', 'Hana', 'Amira'],
      last: ['Abdullah', 'Ismail', 'Ibrahim', 'Rahman', 'Hassan', 'Othman', 'Yusof', 'Hamid', 'Aziz', 'Razak']
    },
    id: {
      male: ['Budi', 'Agus', 'Rizky', 'Dimas', 'Andi', 'Fajar', 'Hendra', 'Yoga', 'Arif', 'Bayu'],
      female: ['Siti', 'Dewi', 'Putri', 'Rina', 'Ayu', 'Indah', 'Fitri', 'Nadia', 'Lestari', 'Wulan'],
      last: ['Santoso', 'Wijaya', 'Saputra', 'Pratama', 'Hidayat', 'Kurniawan', 'Setiawan', 'Nugroho', 'Halim', 'Gunawan']
    },
    ph: {
      male: ['Juan', 'Jose', 'Mark', 'John Paul', 'Christian', 'Miguel', 'Carlo', 'Paolo', 'Jericho', 'Rafael'],
      female: ['Maria', 'Angelica', 'Kristine', 'Jasmine', 'Princess', 'Nicole', 'Camille', 'Patricia', 'Joy', 'Bea'],
      last: ['Santos', 'Reyes', 'Cruz', 'Bautista', 'Garcia', 'Mendoza', 'Ramos', 'Aquino', 'Villanueva', 'Dela Cruz']
    },
    africa: {
      male: ['Chinedu', 'Emeka', 'Tunde', 'Oluwaseun', 'Kwame', 'Brian', 'Kevin', 'Sipho', 'Thabo', 'Samuel', 'David', 'Ibrahim'],
      female: ['Ngozi', 'Amaka', 'Funmilayo', 'Aisha', 'Wanjiru', 'Akinyi', 'Zanele', 'Thandiwe', 'Grace', 'Faith', 'Blessing'],
      last: ['Okafor', 'Adeyemi', 'Okonkwo', 'Balogun', 'Mwangi', 'Otieno', 'Kamau', 'Nkosi', 'Dlamini', 'Mokoena', 'Abubakar']
    },
    jp: {
      male: ['Haruto', 'Yuto', 'Sota', 'Ren', 'Takumi', 'Kenta', 'Daiki', 'Shota', 'Riku', 'Kaito'],
      female: ['Yui', 'Aoi', 'Hina', 'Sakura', 'Yuna', 'Mei', 'Akari', 'Rin', 'Miyu', 'Haruka'],
      last: ['Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Kato']
    },
    cn: {
      male: ['Wei', 'Hao', 'Jun', 'Lei', 'Yang', 'Chen', 'Ming', 'Jie', 'Tao', 'Bo'],
      female: ['Li', 'Mei', 'Xin', 'Yan', 'Jing', 'Hui', 'Ying', 'Xiu', 'Lan', 'Fang'],
      last: ['Wang', 'Li', 'Zhang', 'Liu', 'Chen', 'Yang', 'Huang', 'Zhao', 'Wu', 'Zhou', 'Lin', 'Tan']
    },
    kr: {
      male: ['Min-jun', 'Seo-jun', 'Ji-ho', 'Do-yun', 'Hyun-woo', 'Jun-seo', 'Ji-hoon', 'Sung-min'],
      female: ['Seo-yeon', 'Ji-woo', 'Ha-eun', 'Soo-ah', 'Min-seo', 'Ye-jin', 'Ji-min', 'Yu-na'],
      last: ['Kim', 'Lee', 'Park', 'Choi', 'Jung', 'Kang', 'Cho', 'Yoon', 'Jang', 'Lim']
    }
  };

  const GROUP = {
    BD: 'bd', IN: 'in', PK: 'pk', NP: 'np', LK: 'lk',
    AE: 'arab', SA: 'arab', QA: 'arab', KW: 'arab', OM: 'arab', EG: 'arab',
    US: 'west', CA: 'west', GB: 'west', IE: 'west', AU: 'west', NZ: 'west',
    DE: 'de', FR: 'fr', ES: 'hisp', MX: 'hisp', IT: 'it', BR: 'br', NL: 'nl', TR: 'tr',
    MY: 'malay', ID: 'id', PH: 'ph', SG: 'cn',
    NG: 'africa', KE: 'africa', ZA: 'africa',
    JP: 'jp', CN: 'cn', KR: 'kr'
  };

  // ---------- Places: [city, state/region, postal code] + street names + address style ----------
  const PLACES = {
    BD: { style: 'house', cities: [['Dhaka', 'Dhaka', '1205'], ['Dhaka', 'Dhaka', '1212'], ['Chattogram', 'Chattogram', '4000'], ['Sylhet', 'Sylhet', '3100'], ['Rajshahi', 'Rajshahi', '6000'], ['Khulna', 'Khulna', '9100'], ['Gazipur', 'Dhaka', '1700'], ['Cumilla', 'Chattogram', '3500'], ['Mymensingh', 'Mymensingh', '2200'], ['Rangpur', 'Rangpur', '5400'], ['Barishal', 'Barishal', '8200']], streets: ['Dhanmondi', 'Mirpur', 'Uttara', 'Banani', 'Mohammadpur', 'Gulshan', 'Bashundhara R/A', 'Agrabad', 'Zindabazar', 'Shaheb Bazar'] },
    IN: { style: 'house', cities: [['Mumbai', 'Maharashtra', '400050'], ['Bengaluru', 'Karnataka', '560034'], ['New Delhi', 'Delhi', '110017'], ['Hyderabad', 'Telangana', '500081'], ['Chennai', 'Tamil Nadu', '600040'], ['Pune', 'Maharashtra', '411001'], ['Kolkata', 'West Bengal', '700091'], ['Ahmedabad', 'Gujarat', '380009'], ['Jaipur', 'Rajasthan', '302001']], streets: ['MG Road', 'Linking Road', 'Brigade Road', 'Park Street', 'Anna Salai', 'FC Road', 'Banjara Hills Road', 'Sector 18', 'Koramangala 5th Block'] },
    PK: { style: 'house', cities: [['Lahore', 'Punjab', '54000'], ['Karachi', 'Sindh', '75500'], ['Islamabad', 'Islamabad Capital Territory', '44000'], ['Rawalpindi', 'Punjab', '46000'], ['Faisalabad', 'Punjab', '38000'], ['Peshawar', 'Khyber Pakhtunkhwa', '25000']], streets: ['Gulberg III', 'DHA Phase 5', 'Clifton Block 4', 'F-7 Markaz', 'Model Town', 'Johar Town', 'Bahria Town Phase 4'] },
    NP: { style: 'house', cities: [['Kathmandu', 'Bagmati', '44600'], ['Lalitpur', 'Bagmati', '44700'], ['Pokhara', 'Gandaki', '33700'], ['Biratnagar', 'Koshi', '56613']], streets: ['Thamel Marg', 'Durbar Marg', 'Baneshwor', 'Lakeside Road', 'Jawalakhel'] },
    LK: { style: 'west', cities: [['Colombo', 'Western', '00300'], ['Kandy', 'Central', '20000'], ['Galle', 'Southern', '80000'], ['Negombo', 'Western', '11500']], streets: ['Galle Road', 'Duplication Road', 'Peradeniya Road', 'Baseline Road', 'Kandy Road'] },
    US: { style: 'west', cities: [['Austin', 'TX', '78701'], ['Seattle', 'WA', '98101'], ['Denver', 'CO', '80202'], ['Chicago', 'IL', '60601'], ['Boston', 'MA', '02108'], ['San Diego', 'CA', '92101'], ['Atlanta', 'GA', '30303'], ['Portland', 'OR', '97204'], ['Phoenix', 'AZ', '85004'], ['Columbus', 'OH', '43215']], streets: ['Maple Avenue', 'Oak Street', 'Pine Street', 'Cedar Lane', 'Elm Street', 'Washington Avenue', 'Lakeview Drive', 'Park Avenue', 'Sunset Boulevard', 'Hillcrest Road'] },
    CA: { style: 'west', cities: [['Toronto', 'ON', 'M5V 2T6'], ['Vancouver', 'BC', 'V6B 1A1'], ['Montreal', 'QC', 'H3B 1A7'], ['Calgary', 'AB', 'T2P 1J9'], ['Ottawa', 'ON', 'K1P 5J2']], streets: ['King Street West', 'Queen Street', 'Granville Street', 'Bay Street', 'Yonge Street', 'Rue Sainte-Catherine'] },
    GB: { style: 'west', cities: [['London', 'Greater London', 'SW1A 2AA'], ['Manchester', 'Greater Manchester', 'M1 1AE'], ['Birmingham', 'West Midlands', 'B1 1BB'], ['Leeds', 'West Yorkshire', 'LS1 4AP'], ['Bristol', 'Bristol', 'BS1 4DJ'], ['Edinburgh', 'Scotland', 'EH1 1YZ']], streets: ['High Street', 'Station Road', 'Church Lane', 'Victoria Road', 'Kings Road', 'Mill Lane', 'Park Road'] },
    IE: { style: 'west', cities: [['Dublin', 'County Dublin', 'D02 X285'], ['Cork', 'County Cork', 'T12 W8DR'], ['Galway', 'County Galway', 'H91 E2K3']], streets: ['Main Street', 'Grafton Street', 'Patrick Street', 'Shop Street', 'Church Road'] },
    AU: { style: 'west', cities: [['Sydney', 'NSW', '2000'], ['Melbourne', 'VIC', '3000'], ['Brisbane', 'QLD', '4000'], ['Perth', 'WA', '6000'], ['Adelaide', 'SA', '5000']], streets: ['George Street', 'Collins Street', 'Queen Street', 'Hay Street', 'King William Street', 'Pacific Highway'] },
    NZ: { style: 'west', cities: [['Auckland', 'Auckland', '1010'], ['Wellington', 'Wellington', '6011'], ['Christchurch', 'Canterbury', '8011']], streets: ['Queen Street', 'Lambton Quay', 'Colombo Street', 'Ponsonby Road'] },
    AE: { style: 'house', cities: [['Dubai', 'Dubai', '00000'], ['Abu Dhabi', 'Abu Dhabi', '00000'], ['Sharjah', 'Sharjah', '00000']], streets: ['Sheikh Zayed Road', 'Al Wasl Road', 'Jumeirah Beach Road', 'Corniche Road', 'Al Khail Road'] },
    SA: { style: 'house', cities: [['Riyadh', 'Riyadh Province', '12211'], ['Jeddah', 'Makkah Province', '23511'], ['Dammam', 'Eastern Province', '32241']], streets: ['King Fahd Road', 'Olaya Street', 'Tahlia Street', 'Prince Sultan Road'] },
    QA: { style: 'house', cities: [['Doha', 'Doha', '00000'], ['Al Wakrah', 'Al Wakrah', '00000']], streets: ['Salwa Road', 'Al Corniche Street', 'C Ring Road'] },
    KW: { style: 'house', cities: [['Kuwait City', 'Al Asimah', '13001'], ['Hawalli', 'Hawalli', '32001']], streets: ['Gulf Road', 'Fahad Al-Salem Street', 'Tunis Street'] },
    OM: { style: 'house', cities: [['Muscat', 'Muscat', '112'], ['Salalah', 'Dhofar', '211']], streets: ['Sultan Qaboos Street', 'Al Khuwair Street'] },
    EG: { style: 'house', cities: [['Cairo', 'Cairo', '11511'], ['Giza', 'Giza', '12511'], ['Alexandria', 'Alexandria', '21500']], streets: ['Tahrir Street', 'El Nasr Road', 'Corniche El Nil', 'Abbas El Akkad Street'] },
    MY: { style: 'west', cities: [['Kuala Lumpur', 'Wilayah Persekutuan', '50450'], ['Petaling Jaya', 'Selangor', '46000'], ['George Town', 'Penang', '10200'], ['Johor Bahru', 'Johor', '80000']], streets: ['Jalan Bukit Bintang', 'Jalan Ampang', 'Jalan SS2/24', 'Jalan Penang', 'Jalan Tun Razak'] },
    SG: { style: 'west', cities: [['Singapore', 'Singapore', '238859'], ['Singapore', 'Singapore', '608526'], ['Singapore', 'Singapore', '529510']], streets: ['Orchard Road', 'Tampines Avenue 4', 'Jurong West Street 41', 'Ang Mo Kio Avenue 3'] },
    ID: { style: 'west', cities: [['Jakarta', 'DKI Jakarta', '10220'], ['Surabaya', 'Jawa Timur', '60271'], ['Bandung', 'Jawa Barat', '40115'], ['Yogyakarta', 'DI Yogyakarta', '55223']], streets: ['Jalan Sudirman', 'Jalan Thamrin', 'Jalan Malioboro', 'Jalan Gatot Subroto'] },
    PH: { style: 'west', cities: [['Quezon City', 'Metro Manila', '1100'], ['Makati', 'Metro Manila', '1226'], ['Cebu City', 'Cebu', '6000'], ['Davao City', 'Davao del Sur', '8000']], streets: ['Ayala Avenue', 'Katipunan Avenue', 'Rizal Street', 'Osmeña Boulevard'] },
    NG: { style: 'west', cities: [['Lagos', 'Lagos', '101241'], ['Abuja', 'FCT', '900288'], ['Ibadan', 'Oyo', '200221'], ['Port Harcourt', 'Rivers', '500272']], streets: ['Admiralty Way', 'Allen Avenue', 'Adeola Odeku Street', 'Aminu Kano Crescent'] },
    KE: { style: 'west', cities: [['Nairobi', 'Nairobi County', '00100'], ['Mombasa', 'Mombasa County', '80100'], ['Kisumu', 'Kisumu County', '40100']], streets: ['Moi Avenue', 'Kenyatta Avenue', 'Ngong Road', 'Waiyaki Way'] },
    ZA: { style: 'west', cities: [['Johannesburg', 'Gauteng', '2001'], ['Cape Town', 'Western Cape', '8001'], ['Durban', 'KwaZulu-Natal', '4001'], ['Pretoria', 'Gauteng', '0002']], streets: ['Long Street', 'Jan Smuts Avenue', 'Florida Road', 'Church Street'] },
    DE: { style: 'eu', cities: [['Berlin', 'Berlin', '10115'], ['München', 'Bayern', '80331'], ['Hamburg', 'Hamburg', '20095'], ['Köln', 'Nordrhein-Westfalen', '50667'], ['Frankfurt am Main', 'Hessen', '60311']], streets: ['Hauptstraße', 'Bahnhofstraße', 'Gartenstraße', 'Schulstraße', 'Lindenstraße', 'Bergstraße'] },
    FR: { style: 'fr', cities: [['Paris', 'Île-de-France', '75011'], ['Lyon', 'Auvergne-Rhône-Alpes', '69002'], ['Marseille', "Provence-Alpes-Côte d'Azur", '13001'], ['Toulouse', 'Occitanie', '31000'], ['Bordeaux', 'Nouvelle-Aquitaine', '33000']], streets: ['rue de la République', 'avenue Victor Hugo', 'rue Pasteur', 'boulevard Voltaire', 'rue des Lilas'] },
    ES: { style: 'eu', cities: [['Madrid', 'Madrid', '28013'], ['Barcelona', 'Cataluña', '08002'], ['Valencia', 'Valencia', '46002'], ['Sevilla', 'Andalucía', '41001']], streets: ['Calle Mayor', 'Gran Vía', 'Calle de Alcalá', 'Avenida Diagonal', 'Calle Real'] },
    IT: { style: 'eu', cities: [['Roma', 'Lazio', '00184'], ['Milano', 'Lombardia', '20121'], ['Torino', 'Piemonte', '10121'], ['Firenze', 'Toscana', '50123'], ['Napoli', 'Campania', '80132']], streets: ['Via Roma', 'Via Garibaldi', 'Corso Italia', 'Via Dante', 'Via Mazzini'] },
    NL: { style: 'eu', cities: [['Amsterdam', 'Noord-Holland', '1012 AB'], ['Rotterdam', 'Zuid-Holland', '3011 AD'], ['Utrecht', 'Utrecht', '3511 LX'], ['Den Haag', 'Zuid-Holland', '2511 BT']], streets: ['Kerkstraat', 'Dorpsstraat', 'Schoolstraat', 'Molenweg', 'Stationsweg'] },
    TR: { style: 'eu', cities: [['İstanbul', 'İstanbul', '34367'], ['Ankara', 'Ankara', '06420'], ['İzmir', 'İzmir', '35210'], ['Bursa', 'Bursa', '16010']], streets: ['Atatürk Caddesi', 'İstiklal Caddesi', 'Cumhuriyet Caddesi', 'Bağdat Caddesi'] },
    BR: { style: 'eu', cities: [['São Paulo', 'SP', '01310-100'], ['Rio de Janeiro', 'RJ', '22041-001'], ['Belo Horizonte', 'MG', '30130-000'], ['Curitiba', 'PR', '80010-000']], streets: ['Avenida Paulista', 'Rua das Flores', 'Avenida Atlântica', 'Rua Augusta', 'Rua XV de Novembro'] },
    MX: { style: 'eu', cities: [['Ciudad de México', 'CDMX', '06600'], ['Guadalajara', 'Jalisco', '44100'], ['Monterrey', 'Nuevo León', '64000'], ['Puebla', 'Puebla', '72000']], streets: ['Avenida Reforma', 'Calle Madero', 'Avenida Insurgentes', 'Calle Juárez'] },
    JP: { style: 'west', cities: [['Tokyo', 'Tokyo', '150-0002'], ['Osaka', 'Osaka', '530-0001'], ['Yokohama', 'Kanagawa', '220-0011'], ['Kyoto', 'Kyoto', '600-8216']], streets: ['Shibuya 2-chome', 'Umeda 1-chome', 'Minatomirai 3-chome', 'Shinjuku 3-chome'] },
    CN: { style: 'west', cities: [['Shanghai', 'Shanghai', '200040'], ['Beijing', 'Beijing', '100020'], ['Shenzhen', 'Guangdong', '518048'], ['Hangzhou', 'Zhejiang', '310006']], streets: ['Nanjing Road', 'Jianguo Road', 'Shennan Avenue', 'Wensan Road'] },
    KR: { style: 'west', cities: [['Seoul', 'Seoul', '06164'], ['Busan', 'Busan', '48058'], ['Incheon', 'Incheon', '21999']], streets: ['Teheran-ro', 'Gangnam-daero', 'Haeundae-ro', 'Sejong-daero'] }
  };

  const RELIGION = { BD: 'Islam', PK: 'Islam', AE: 'Islam', SA: 'Islam', QA: 'Islam', KW: 'Islam', OM: 'Islam', EG: 'Islam', MY: 'Islam', ID: 'Islam', TR: 'Islam', IN: 'Hinduism', NP: 'Hinduism', LK: 'Buddhism' };

  const COMPANY_SUFFIX = { BD: 'Ltd.', IN: 'Pvt. Ltd.', PK: '(Pvt) Ltd.', US: 'Inc.', CA: 'Inc.', GB: 'Ltd', IE: 'Ltd', AU: 'Pty Ltd', NZ: 'Ltd', DE: 'GmbH', FR: 'SARL', ES: 'S.L.', IT: 'S.r.l.', NL: 'B.V.', BR: 'Ltda.', MX: 'S.A. de C.V.', TR: 'A.Ş.', MY: 'Sdn. Bhd.', SG: 'Pte. Ltd.', ID: 'PT', JP: 'K.K.', ZA: '(Pty) Ltd', NG: 'Ltd', KE: 'Ltd' };
  const COMPANY_WORDS = ['Bright', 'Nova', 'Green Leaf', 'Blue Ocean', 'Summit', 'Pioneer', 'Silverline', 'Horizon', 'Crescent', 'Apex', 'Northstar', 'Evergreen', 'Golden Gate', 'Skyline'];
  const COMPANY_TAIL = ['Technologies', 'Solutions', 'Traders', 'Consulting', 'Logistics', 'Foods', 'Textiles', 'Digital', 'Enterprises', 'Systems', 'Pharma', 'Builders'];
  const JOBS = ['Software Engineer', 'Marketing Executive', 'Accountant', 'Project Manager', 'Sales Manager', 'Graphic Designer', 'Business Analyst', 'HR Officer', 'Data Analyst', 'Customer Support Specialist', 'Operations Manager', 'Teacher', 'Civil Engineer', 'Product Designer'];
  const UNIVERSITIES = {
    BD: ['University of Dhaka', 'BUET', 'North South University', 'BRAC University', 'Jahangirnagar University', 'Rajshahi University'],
    IN: ['University of Delhi', 'IIT Bombay', 'Anna University', 'University of Mumbai'],
    PK: ['LUMS', 'University of the Punjab', 'NUST', 'University of Karachi'],
    default: ['State University', 'City College', 'National University', 'Institute of Technology']
  };
  const MESSAGES = [
    "I'm interested in learning more about your services. Please contact me at your earliest convenience.",
    'Looking forward to hearing from you. Feel free to reach me by phone or email.',
    "I'd like to request more information about pricing and availability. Thank you!",
    'Please let me know the next steps. I am available on weekdays after 10 AM.',
    'Thank you for the quick response. I would appreciate a call back regarding my inquiry.'
  ];
  const BIOS = [
    'Detail-oriented professional with a passion for solving problems and learning new skills.',
    'I enjoy working with people, building useful things and exploring new places on weekends.',
    'Experienced team player focused on quality work, clear communication and continuous improvement.'
  ];
  const SUBJECTS = ['Inquiry about your services', 'Request for information', 'Partnership opportunity', 'Question about my order', 'Follow-up on previous request'];

  // ---------- Persona ----------
  function makePassword() {
    const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#$%&*?'];
    let pw = sets.map((s) => pick(s.split(''))).join('');
    const all = sets.join('');
    while (pw.length < 14) pw += pick(all.split(''));
    return pw.split('').sort(() => Math.random() - 0.5).join('');
  }

  function buildAddress(code, place) {
    const p = PLACES[code] || PLACES.US;
    const street = pick(p.streets);
    let line1;
    if (p.style === 'house') line1 = 'House ' + rand(3, 120) + ', Road ' + rand(1, 27) + ', ' + street;
    else if (p.style === 'eu') line1 = street + ' ' + rand(2, 140);
    else if (p.style === 'fr') line1 = rand(2, 140) + ' ' + street;
    else line1 = rand(12, 4800) + ' ' + street;
    return {
      line1,
      line2: pick(['Apt ' + rand(1, 20) + pick(['A', 'B', 'C']), 'Floor ' + rand(2, 12), 'Flat ' + rand(1, 9) + pick(['A', 'B', 'C', 'D']), 'Suite ' + rand(100, 900)]),
      city: place[0],
      state: place[1],
      zip: place[2],
      country: A.phone.get(code).name,
      countryCode: code
    };
  }

  function createPersona(countryCode, seed) {
    const code = A.phone.COUNTRIES[countryCode] ? countryCode : 'BD';
    const names = NAMES[GROUP[code] || 'west'];
    const gender = seed && /^f/i.test(seed.gender || '') ? 'female' : seed && /^m/i.test(seed.gender || '') ? 'male' : pick(['male', 'female']);
    const firstName = (seed && seed.firstName) || pick(names[gender]);
    const lastName = (seed && seed.lastName) || pick(names.last);
    const middleName = pick(names[gender]);
    const age = rand(22, 45);
    const now = new Date();
    const dob = new Date(now.getFullYear() - age, rand(0, 11), rand(1, 28));
    const num = pick([String(rand(1, 99)), String(dob.getFullYear()), String(dob.getFullYear()).slice(2), '']);
    const email =
      seed && seed.email && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(seed.email)
        ? seed.email
        : ascii(firstName) + pick(['.', '', '_']) + ascii(lastName) + num + '@gmail.com';
    const phoneNational = seed && seed.phone && A.phone.isValid(code, seed.phone)
      ? normalizeToNational(code, seed.phone)
      : A.phone.national(code);
    const place = pick((PLACES[code] || PLACES.US).cities);
    const companyName = Math.random() < 0.5
      ? pick(COMPANY_WORDS) + ' ' + pick(COMPANY_TAIL)
      : lastName + ' ' + pick(COMPANY_TAIL);
    const suffix = COMPANY_SUFFIX[code] || 'Ltd.';
    const company = suffix === 'PT' ? 'PT ' + companyName : companyName + ' ' + suffix;
    const user = ascii(firstName) + pick(['_', '.', '']) + ascii(lastName).slice(0, 6) + rand(1, 999);
    const fatherFirst = pick(names.male);
    const motherFirst = pick(names.female);

    return {
      countryCode: code,
      gender,
      firstName,
      lastName,
      middleName,
      fullName: firstName + ' ' + lastName,
      fatherName: fatherFirst + ' ' + lastName,
      motherName: motherFirst + ' ' + (GROUP[code] === 'bd' ? pick(['Begum', 'Khatun', 'Akter']) : lastName),
      email,
      username: user.slice(0, 20),
      phoneNational,
      password: makePassword(),
      age,
      dob,
      address: buildAddress(code, place),
      company,
      jobTitle: pick(JOBS),
      website: 'https://www.' + ascii(companyName).slice(0, 18) + '.com',
      university: pick(UNIVERSITIES[code] || UNIVERSITIES.default),
      religion: RELIGION[code] || 'Christianity',
      bloodGroup: pick(['A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-']),
      maritalStatus: age > 30 ? 'Married' : 'Single',
      nationality: nationalityOf(code)
    };
  }

  function normalizeToNational(code, value) {
    const c = A.phone.get(code);
    let digits = String(value).replace(/\D/g, '').replace(/^00/, '');
    if (digits.startsWith(c.dial) && digits.length > c.dial.length + 6) digits = c.trunk + digits.slice(c.dial.length);
    return digits;
  }

  const DEMONYM = { BD: 'Bangladeshi', IN: 'Indian', PK: 'Pakistani', NP: 'Nepali', LK: 'Sri Lankan', US: 'American', CA: 'Canadian', GB: 'British', IE: 'Irish', AU: 'Australian', NZ: 'New Zealander', AE: 'Emirati', SA: 'Saudi', QA: 'Qatari', KW: 'Kuwaiti', OM: 'Omani', EG: 'Egyptian', MY: 'Malaysian', SG: 'Singaporean', ID: 'Indonesian', PH: 'Filipino', NG: 'Nigerian', KE: 'Kenyan', ZA: 'South African', DE: 'German', FR: 'French', ES: 'Spanish', IT: 'Italian', NL: 'Dutch', TR: 'Turkish', BR: 'Brazilian', MX: 'Mexican', JP: 'Japanese', CN: 'Chinese', KR: 'South Korean' };
  function nationalityOf(code) {
    return DEMONYM[code] || A.phone.get(code).name;
  }

  // ---------- Field classification ----------
  const RULES = [
    ['skip', /captcha|honeypot|\bsearch\b|^\s*q\s*$|coupon|promo.?code|voucher/],
    ['confirm_email', /(confirm|repeat|re-?enter|retype|verify|again).{0,20}e-?mail|e-?mail.{0,20}(confirm|again|repeat|verify)/],
    ['email', /e-?mail|email-?address/],
    ['confirm_password', /(confirm|repeat|re-?enter|retype|verify|again).{0,20}(pass|pwd)|(pass|pwd).{0,20}(confirm|again|repeat|verify)/],
    ['password', /password|passcode|\bpwd\b|\bpass\b/],
    ['zip', /\bzip|postal|post.?code|postcode|pin.?code|pincode/],
    ['otp', /\botp\b|one.?time|verification.?code|\bpin\b/],
    ['phone', /phone|mobile|\bcell|\btel\b|telephone|whats\s?app|contact.?(no|num)|bkash|nagad|rocket|msisdn/],
    ['father_name', /father|husband|guardian/],
    ['mother_name', /mother|\bwife\b|spouse/],
    ['company', /company|organi[sz]ation|employer|business.?name|\bfirm\b|workplace/],
    ['job_title', /job.?title|designation|occupation|profession|position|\brole\b|job\b/],
    ['honorific', /salutation|honorific|prefix|\btitle\b/],
    ['first_name', /first.?name|given.?name|\bfname\b|forename|firstname|\bfirst\b|name.?first/],
    ['last_name', /last.?name|surname|family.?name|\blname\b|lastname|\blast\b/],
    ['middle_name', /middle.?name|\bmiddle\b/],
    ['username', /user.?name|login|nick.?name|handle|user.?id|screen.?name/],
    ['dob', /birth|\bdob\b|birthday|born/],
    ['age', /\bage\b|your age/],
    ['gender', /gender|\bsex\b/],
    ['marital', /marital|married/],
    ['religion', /religion|faith/],
    ['blood', /blood/],
    ['nationality', /nationality|citizenship/],
    ['national_id', /\bnid\b|national.?id|passport|\bssn\b|social.?security|tax.?id|\btin\b|\bpan\b|aadhaar|cnic|birth.?reg/],
    ['address2', /address.?(line)?.?2|apartment|\bapt\b|suite|\bunit\b|\bflat\b|building/],
    ['city', /\bcity|\btown|district|upazila|thana|locality|suburb|municipality/],
    ['state', /\bstate\b|province|region|county|division|prefecture/],
    ['country', /country|nation\b/],
    ['address', /address|street|addr|\broad\b|location/],
    ['website', /website|homepage|web.?site|portfolio|\burl\b|linkedin|github|facebook|twitter|instagram|profile.?link/],
    ['university', /university|college|school|institut|education|degree|alma/],
    ['subject', /subject|topic|headline|\btitle\b/],
    ['message', /message|comment|description|\bbio\b|about|details|note|feedback|question|inquiry|enquiry|cover.?letter|\bwhy\b|tell us|summary|experience|reason/],
    ['amount', /salary|amount|price|budget|income|cost|fee/],
    ['quantity', /quantity|\bqty\b|count|number of|how many|guests|persons|people/],
    ['full_name', /full.?name|your.?name|\bname\b|contact.?person|applicant|name/]
  ];

  const AUTOCOMPLETE = {
    email: 'email', 'given-name': 'first_name', 'family-name': 'last_name', 'additional-name': 'middle_name', name: 'full_name',
    tel: 'phone', 'tel-national': 'phone', 'tel-local': 'phone', username: 'username', 'new-password': 'password', 'current-password': 'password',
    'street-address': 'address', 'address-line1': 'address', 'address-line2': 'address2', 'address-level2': 'city', 'address-level1': 'state',
    'postal-code': 'zip', country: 'country', 'country-name': 'country', organization: 'company', 'organization-title': 'job_title',
    bday: 'dob', sex: 'gender', url: 'website', 'honorific-prefix': 'honorific', 'one-time-code': 'otp'
  };

  function classify(f) {
    const ac = (f.autocomplete || '').toLowerCase().split(/\s+/).pop();
    if (AUTOCOMPLETE[ac]) return AUTOCOMPLETE[ac];
    if (f.kind === 'email') return 'email';
    if (f.kind === 'password') {
      const t = (f.label + ' ' + f.name + ' ' + f.placeholder).toLowerCase();
      return /(confirm|repeat|re-?enter|retype|verify|again)/.test(t) ? 'confirm_password' : 'password';
    }
    if (f.kind === 'tel') return 'phone';
    if (f.kind === 'url') return 'website';
    if (f.kind === 'search') return 'skip';
    const clean = (s) => String(s || '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-[\].]/g, ' ').toLowerCase();
    // Label/name/placeholder decide first; helper text only if they say nothing useful.
    const texts = [clean([f.label, f.name, f.placeholder].join(' ')), clean(f.help)];
    for (const text of texts) {
      if (!text.trim()) continue;
      for (const [type, re] of RULES) {
        if (!re.test(text)) continue;
        if (type === 'honorific' && f.kind !== 'select' && f.kind !== 'radio' && !/salutation|honorific|prefix/.test(text)) return 'subject';
        return type;
      }
    }
    if (f.kind === 'textarea' || f.kind === 'contenteditable') return 'message';
    return 'text';
  }

  // ---------- Value generation ----------
  const isoDate = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  function futureDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + rand(3, days));
    return d;
  }

  function dateForType(kind, d) {
    switch (kind) {
      case 'date': return isoDate(d);
      case 'month': return d.getFullYear() + '-' + pad(d.getMonth() + 1);
      case 'week': {
        const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        const day = t.getUTCDay() || 7;
        t.setUTCDate(t.getUTCDate() + 4 - day);
        const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
        const week = Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
        return t.getUTCFullYear() + '-W' + pad(week);
      }
      case 'datetime-local': return isoDate(d) + 'T' + pad(rand(9, 17)) + ':' + pick(['00', '15', '30', '45']);
      case 'time': return pad(rand(9, 17)) + ':' + pick(['00', '15', '30', '45']);
      default: return null;
    }
  }

  // Format a date for a plain text field, guessing format from placeholder.
  function dateForText(d, placeholder) {
    const p = (placeholder || '').toLowerCase();
    const dd = pad(d.getDate());
    const mm = pad(d.getMonth() + 1);
    const yyyy = d.getFullYear();
    if (/^y{4}.m{2}.d{2}/.test(p)) return yyyy + p[4] + mm + p[7] + dd;
    if (/^m{2}.d{2}.y{4}/.test(p)) return mm + p[2] + dd + p[5] + yyyy;
    if (/^d{2}.m{2}.y{4}/.test(p)) return dd + p[2] + mm + p[5] + yyyy;
    return dd + '/' + mm + '/' + yyyy;
  }

  function phoneFor(f, persona) {
    const code = persona.countryCode;
    const nat = persona.phoneNational;
    const intl = A.phone.toInternational(code, nat);
    const hint = (f.placeholder || '') + ' ' + (f.label || '') + ' ' + (f.pattern || '');
    const wantsIntl = /\+\d/.test(hint) || /country code|international/i.test(hint);
    // If the page shows the dial code separately (e.g. a "+880" prefix box), use national digits without trunk.
    const hasSeparateDial = new RegExp('\\+\\s?' + A.phone.get(code).dial + '\\b').test(f.label || '') && !wantsIntlInPlaceholder(f);
    const dial = A.phone.get(code).dial;
    const noTrunk = intl.slice(dial.length); // national number without the leading 0
    let value = wantsIntl && !hasSeparateDial ? '+' + intl : nat;
    if (hasSeparateDial) value = noTrunk;

    // Pick the variant whose digit count fits the placeholder (e.g. "1XXXXXXXXX" after a "+880" box)
    // or the field's maxlength.
    const ph = (f.placeholder || '').replace(/^\+/, '');
    const slots = (ph.match(/[\dxX#_•*]/g) || []).length;
    const variants = [value.replace(/\D/g, ''), nat, noTrunk, intl];
    const fit = (len) => variants.find((v) => v.length === len);
    if (slots >= 6 && fit(slots)) {
      const digits = fit(slots);
      const shaped = A.phone.formatLike(digits, ph);
      value = (digits === intl && /^\+/.test(f.placeholder) ? '+' : '') + (shaped || digits);
    } else if (f.maxLength > 0 && value.length > f.maxLength) {
      const v = variants.filter((x) => x.length <= f.maxLength).sort((a, b) => b.length - a.length)[0];
      value = v || value.replace(/\D/g, '').slice(-f.maxLength);
    }
    return value;
  }

  function wantsIntlInPlaceholder(f) {
    return /\+\d/.test(f.placeholder || '');
  }

  function textFor(type, f, persona) {
    const a = persona.address;
    switch (type) {
      case 'email':
      case 'confirm_email': return persona.email;
      case 'password':
      case 'confirm_password': return persona.password;
      case 'phone': return phoneFor(f, persona);
      case 'otp': return String(rand(100000, 999999)).slice(0, f.maxLength > 0 ? f.maxLength : 6);
      case 'first_name': return persona.firstName;
      case 'last_name': return persona.lastName;
      case 'middle_name': return persona.middleName;
      case 'full_name': return persona.fullName;
      case 'father_name': return persona.fatherName;
      case 'mother_name': return persona.motherName;
      case 'username': return persona.username;
      case 'company': return persona.company;
      case 'job_title': return persona.jobTitle;
      case 'honorific': return persona.gender === 'male' ? 'Mr.' : 'Ms.';
      case 'dob': return dateForText(persona.dob, f.placeholder);
      case 'age': return String(persona.age);
      case 'gender': return persona.gender === 'male' ? 'Male' : 'Female';
      case 'marital': return persona.maritalStatus;
      case 'religion': return persona.religion;
      case 'blood': return persona.bloodGroup;
      case 'nationality': return persona.nationality;
      case 'national_id': return String(rand(1000000000, 9999999999)) + (persona.countryCode === 'BD' ? String(rand(100, 999)) : '');
      case 'address': return a.line1;
      case 'address2': return a.line2;
      case 'city': return a.city;
      case 'state': return a.state;
      case 'zip': return a.zip;
      case 'country': return a.country;
      case 'website': return persona.website;
      case 'university': return persona.university;
      case 'subject': return pick(SUBJECTS);
      case 'message': return /bio|about|summary|experience/i.test(f.label + f.name) ? pick(BIOS) : pick(MESSAGES);
      case 'amount': return String(rand(5, 120) * 1000);
      case 'quantity': return String(rand(1, 5));
      default: return null;
    }
  }

  function genericText(f) {
    const t = (f.label || f.placeholder || f.name || '').toLowerCase();
    if (/code|ref|id\b|number|no\.?$/.test(t)) return 'REF-' + rand(10000, 99999);
    return pick(['Standard', 'General inquiry', 'Online', 'Regular', 'Weekday mornings', 'Not applicable']);
  }

  function numberFor(type, f, persona) {
    const min = f.min !== '' && f.min !== undefined && !isNaN(+f.min) ? +f.min : null;
    const max = f.max !== '' && f.max !== undefined && !isNaN(+f.max) ? +f.max : null;
    let v;
    if (type === 'age') v = persona.age;
    else if (type === 'phone') v = persona.phoneNational;
    else if (type === 'zip') v = String(persona.address.zip).replace(/\D/g, '') || rand(1000, 9999);
    else if (type === 'otp') v = rand(100000, 999999);
    else if (type === 'amount') v = rand(5, 120) * 1000;
    else if (type === 'quantity') v = rand(1, 5);
    else v = rand(min !== null ? min : 1, max !== null ? max : Math.max((min || 0) + 10, 100));
    if (typeof v === 'number') {
      if (min !== null && v < min) v = min;
      if (max !== null && v > max) v = max;
    }
    return String(v);
  }

  // ---------- Option choosing (select / radio) ----------
  const PLACEHOLDER_OPT = /^(\s*|-+.*|—.*|select.*|choose.*|please.*|pick.*|none|n\/a|--.*)$/i;

  function realOptions(options) {
    return options.filter((o) => !o.disabled && !(PLACEHOLDER_OPT.test(o.text || '') && (o.value === '' || /^(0|-1|select|none)?$/i.test(o.value))));
  }

  function matchOption(options, candidates) {
    const norm = (s) => String(s || '').trim().toLowerCase();
    for (const c of candidates) {
      if (c === null || c === undefined || c === '') continue;
      const cn = norm(c);
      const exact = options.find((o) => norm(o.value) === cn || norm(o.text) === cn);
      if (exact) return exact;
    }
    for (const c of candidates) {
      if (!c || String(c).length < 3) continue;
      const cn = norm(c);
      const partial = options.find((o) => norm(o.text).includes(cn) || (cn.length > 3 && cn.includes(norm(o.text)) && norm(o.text).length > 2));
      if (partial) return partial;
    }
    return null;
  }

  function optionFor(type, f, persona) {
    const opts = realOptions(f.options || []);
    if (!opts.length) return null;
    const a = persona.address;
    const text = (f.label + ' ' + f.name).toLowerCase();
    let cand = [];
    const c = A.phone.get(persona.countryCode);
    if (type === 'gender') cand = persona.gender === 'male' ? ['male', 'm', 'man', 'Mr'] : ['female', 'f', 'woman', 'Ms'];
    else if (type === 'honorific') cand = persona.gender === 'male' ? ['Mr', 'Mr.'] : ['Ms', 'Ms.', 'Mrs', 'Miss'];
    else if (type === 'country' || type === 'nationality') cand = [persona.countryCode, c.name, ...c.alias, persona.nationality, '+' + c.dial];
    else if (type === 'phone') cand = ['+' + c.dial, c.dial, persona.countryCode, c.name];
    else if (type === 'city') cand = [a.city];
    else if (type === 'state') cand = [a.state];
    else if (type === 'religion') cand = [persona.religion, persona.religion === 'Islam' ? 'Muslim' : persona.religion === 'Hinduism' ? 'Hindu' : persona.religion === 'Buddhism' ? 'Buddhist' : 'Christian'];
    else if (type === 'blood') cand = [persona.bloodGroup];
    else if (type === 'marital') cand = [persona.maritalStatus];
    else if (/\bday\b|dd\b|birth.?day/.test(text) && !/month|year/.test(text)) cand = [String(persona.dob.getDate()), pad(persona.dob.getDate())];
    else if (/month|\bmm\b/.test(text)) {
      const m = persona.dob.getMonth();
      const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      cand = [String(m + 1), pad(m + 1), names[m], names[m].slice(0, 3)];
    } else if (/year|yyyy/.test(text)) cand = [String(persona.dob.getFullYear())];
    else if (type === 'age') cand = [String(persona.age)];

    const hit = matchOption(opts, cand);
    if (hit) return hit.value;
    if (f.multiple) {
      const n = Math.min(opts.length, rand(1, 2));
      return opts.slice().sort(() => Math.random() - 0.5).slice(0, n).map((o) => o.value);
    }
    return pick(opts).value;
  }

  function checkboxFor(f) {
    const t = (f.label + ' ' + f.name + ' ' + f.help).toLowerCase();
    if (/agree|terms|accept|consent|policy|confirm|acknowledge|certify|privacy|i have read/.test(t)) return true;
    if (/newsletter|subscribe|marketing|promotion|offers|spam/.test(t)) return false;
    return Math.random() < 0.6;
  }

  // Main entry: value for a scanned field. Returns null to leave it alone.
  function valueFor(f, persona) {
    const type = f.guess || classify(f);
    if (type === 'skip') return null;
    if (f.kind === 'file') return 'generated-file'; // the file itself is made by content/files.js
    if (f.kind === 'checkbox' || f.kind === 'aria-checkbox') return checkboxFor(f);
    if (f.kind === 'select' || f.kind === 'radio' || f.kind === 'aria-select' || f.kind === 'aria-radio') return optionFor(type, f, persona);
    if (f.kind === 'combobox') {
      // Options aren't known until the list opens: give a sensible search text ('' = just pick the first option).
      const t = ['country', 'nationality', 'city', 'state', 'gender', 'religion', 'blood', 'marital', 'job_title', 'company', 'university'].includes(type)
        ? textFor(type, f, persona)
        : '';
      return t || '';
    }
    if (f.kind === 'color') return '#' + rand(0, 0xffffff).toString(16).padStart(6, '0');
    if (f.kind === 'range') return numberFor('number', f, persona);
    if (f.kind === 'number') return numberFor(type, f, persona);
    if (['date', 'month', 'week', 'datetime-local', 'time'].includes(f.kind)) {
      const d = type === 'dob' ? persona.dob : futureDate(60);
      return dateForType(f.kind, d);
    }
    // Text boxes that hold a date (read-only date pickers, "Start date", "Appointment date"…).
    if (f.readonlyPicker || (type !== 'dob' && /\bdate\b/i.test(f.label || '') && f.kind === 'text')) {
      return dateForText(type === 'dob' ? persona.dob : futureDate(60), f.placeholder);
    }
    let v = textFor(type, f, persona);
    if (v === null) v = genericText(f);
    if (f.maxLength > 0 && v.length > f.maxLength) v = v.slice(0, f.maxLength);
    return v;
  }

  A.fake = { createPersona, classify, valueFor, realOptions, matchOption, makePassword, isoDate, PLACEHOLDER_OPT };
})();

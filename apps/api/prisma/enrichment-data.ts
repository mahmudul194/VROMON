export interface FoodSpotSeed {
  spot_name: string;
  famous_dishes: string;
  meal_type: string;
  avg_cost_bdt: number;
  short_note: string;
}

export interface StayAreaSeed {
  area_name: string;
  budget_tier: 'Budget' | 'Mid-range' | 'Premium';
  avg_room_rate_bdt: number;
  why_stay_here: string;
}

export interface ExtraAttractionSeed {
  name: string;
  description: string;
  est_hours: number;
}

export interface DestinationEnrichment {
  main_terminal_name?: string;
  local_transport_note?: string;
  extra_attractions?: ExtraAttractionSeed[];
  food_spots: FoodSpotSeed[];
  stay_areas: StayAreaSeed[];
}

export const DESTINATION_ENRICHMENT: Record<string, DestinationEnrichment> = {
  Dhaka: {
    food_spots: [
      {
        spot_name: 'Old Dhaka (Nazira Bazar & Chawkbazar)',
        famous_dishes: 'Kacchi Biryani, Morog Polao, Bakarkhani, Borhani',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 380,
        short_note: 'Best visited in the afternoon/evening near Lalbagh and Ahsan Manzil.',
      },
      {
        spot_name: 'Dhanmondi Satmasjid Road & Bailey Road',
        famous_dishes: 'Tehari, Fuchka, Pitha & Modern Bengali Platters',
        meal_type: 'Snacks/Dinner',
        avg_cost_bdt: 350,
        short_note: 'Family-friendly evening dining belt with easy Metro/CNG access.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Dhanmondi / Panthapath',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 3500,
        why_stay_here: 'Central access to museums, Parliament House, and Old Dhaka transit.',
      },
      {
        area_name: 'Gulshan / Banani',
        budget_tier: 'Premium',
        avg_room_rate_bdt: 6500,
        why_stay_here: 'Quiet residential zone with modern hotels and Hatirjheel access.',
      },
    ],
  },
  Gazipur: {
    food_spots: [
      {
        spot_name: 'Joydebpur Bazar & Rajbari Road',
        famous_dishes: 'Bhawal Pitha, Seasonal Jackfruit, Deshi Chicken Curry',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 220,
        short_note: 'Try fresh Bhawal pitha stalls and traditional Bengali rice meals.',
      },
      {
        spot_name: 'Bhawal / Rajendrapur Highway Eateries',
        famous_dishes: 'Khichuri, Duck Curry, Fresh Farm Curd',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 280,
        short_note: 'Convenient stops between Bhawal National Park and Safari Park.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Joydebpur Town Center',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1800,
        why_stay_here: 'Close to Joydebpur rail junction and public buses.',
      },
      {
        area_name: 'Rajendrapur / Salna Eco-Resort Belt',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 3800,
        why_stay_here: 'Leafy resort cottages ideal for family day-outs near Bhawal forest.',
      },
    ],
  },
  Sonargaon: {
    food_spots: [
      {
        spot_name: 'Mograpara & Panam Gate Local Eateries',
        famous_dishes: 'Sonargaon Roshmalai, Meghna River Fish Fry, Panta-Ilish',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 240,
        short_note: 'Authentic sweets and river fish served right outside Folk Arts Museum.',
      },
      {
        spot_name: 'Narayanganj Chashara Food Hubs',
        famous_dishes: 'Chashara Roast Polao, Bakarkhani, Mistidahi',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 260,
        short_note: 'Great stop on the return leg via Dhaka–Chattogram Highway.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Mograpara / Sonargaon Bypass',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1600,
        why_stay_here: '10 minutes from Panam Nagar & Folk Arts Museum by auto-rickshaw.',
      },
      {
        area_name: 'Chashara (Narayanganj Town)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2200,
        why_stay_here: 'More hotel choices and direct bus/train connections to Dhaka.',
      },
    ],
  },
  Narsingdi: {
    food_spots: [
      {
        spot_name: 'Wari-Bateshwar & Belabo Market',
        famous_dishes: 'Sagor Kola (Banana), River Tangra/Pabda Curry, Rasgolla',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 200,
        short_note: 'Sample famous Narsingdi Sagor bananas and rural river-fish lunches.',
      },
      {
        spot_name: 'Narsingdi Bazar Station Road',
        famous_dishes: 'Traditional Chhana Sweets, Bengali Thali, Jhalmuri',
        meal_type: 'Breakfast/Dinner',
        avg_cost_bdt: 220,
        short_note: 'Clean town eateries near the railway junction and bus terminal.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Narsingdi Sadar / Station Road',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Walking distance to Narsingdi Railway Station & Madhabdi transit.',
      },
      {
        area_name: 'Madhabdi / Highway Side',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2200,
        why_stay_here: 'Good base if continuing toward Dream Holiday Park or Belabo.',
      },
    ],
  },
  Manikganj: {
    food_spots: [
      {
        spot_name: 'Baliati & Saturia Local Sweets Hub',
        famous_dishes: 'Hazari Gur (Date Palm Jaggery), Kalojam, Patali Sweets',
        meal_type: 'Snacks/Breakfast',
        avg_cost_bdt: 180,
        short_note: 'Famous Jhitka Hazari Gur is freshest from November to February.',
      },
      {
        spot_name: 'Aricha / Paturia Ghat Riverside Hotels',
        famous_dishes: 'Fresh Padma Hilsa Fry, Boal Curry, Bhorta Platter',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 260,
        short_note: 'Riverfront fish hotels near Aricha Ghat serve hot fresh catch daily.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Manikganj Town (Bus Stand Area)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Easy Easy-Bike transfer to Baliati Palace and Teota Zamindar Bari.',
      },
      {
        area_name: 'Shibalaya / Aricha Road',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1900,
        why_stay_here: 'Convenient for sunset Padma river ghat visits.',
      },
    ],
  },
  Munshiganj: {
    food_spots: [
      {
        spot_name: 'Mawa / Shimulia Ghat Fish Market',
        famous_dishes: 'Crispy Mawa Padma Ilish Fry, Ilish Bhorta, Dal-Rice',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 300,
        short_note: 'Iconic riverside lunch spot; pick your hilsa cut fresh before frying.',
      },
      {
        spot_name: 'Bhagyakul & Sreenagar Sweet Shops',
        famous_dishes: 'Bhagyakul Chhana Sweets, Malai Chop, Doi',
        meal_type: 'Snacks',
        avg_cost_bdt: 150,
        short_note: 'Centuries-old dairy sweet heritage near Bhagyakul Zamindar Bari.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Munshiganj Sadar (Idrakpur Area)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Walkable to Idrakpur Fort and launches.',
      },
      {
        area_name: 'Mawa / Louhajang Eco-Zone',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2400,
        why_stay_here: 'Near Padma Bridge viewpoints and Arial Beel.',
      },
    ],
  },
  Tangail: {
    food_spots: [
      {
        spot_name: 'Porabari & Panch Ani Bazar (Tangail Town)',
        famous_dishes: 'Original Porabari Chamcham, Jamuna Boal Fish, Kalojam',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 220,
        short_note: 'Visit historic sweet shops in Panch Ani Bazar to pack fresh chamcham.',
      },
      {
        spot_name: 'Madhupur & Elenga Highway Stops',
        famous_dishes: 'Honey-infused Madhupur Pineapple, Deshi Bhuna Khichuri',
        meal_type: 'Breakfast/Lunch',
        avg_cost_bdt: 240,
        short_note: 'Seasonal sweet pineapples & forest honey right near Madhupur Park.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Tangail Sadar (Nirala More)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1800,
        why_stay_here: 'Central hub close to Porabari, Mohera Zamindar Bari, and Atiya Mosque.',
      },
      {
        area_name: 'Elenga / Jamuna Resort Belt',
        budget_tier: 'Premium',
        avg_room_rate_bdt: 3600,
        why_stay_here: 'Peaceful resort stay with quick access to Bangabandhu Bridge & Madhupur.',
      },
    ],
  },
  Kishoreganj: {
    food_spots: [
      {
        spot_name: 'Gourango Bazar & Rathkhola (Kishoreganj Town)',
        famous_dishes: 'Madan Gopal Balish Mishti, Haor Boal & Chitol Curry',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 220,
        short_note: 'Must try the pillow-sized Balish Mishti after returning from Nikli.',
      },
      {
        spot_name: 'Nikli Beribadh Boat Ghat Stalls',
        famous_dishes: 'Fresh Haor Fried Rui/Shol, Shutki Bhorta, Hot Cha',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 200,
        short_note: 'Casual lakeside dining right along Nikli Haor embankment.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Kishoreganj Sadar (Station Road)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Steps from Kishoreganj Rail Station; early auto to Nikli Haor.',
      },
      {
        area_name: 'Nikli / Mithamoin Ghat Rest Houses',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2200,
        why_stay_here: 'Direct sunrise access onto the haor all-weather road.',
      },
    ],
  },
  Faridpur: {
    food_spots: [
      {
        spot_name: 'Chawk Bazar & New Market (Faridpur)',
        famous_dishes: 'Khejurer Patali Gur, Padma Hilsa Curry, Chhana Pitha',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 220,
        short_note: 'Winter visitors can buy fresh artisan date-palm gur across the town.',
      },
      {
        spot_name: 'Ambikapur / Riverbank Tea & Bhorta Spots',
        famous_dishes: 'Mashed Shutki & Begun Bhorta, Steamed Rice, Malai Tea',
        meal_type: 'Snacks/Dinner',
        avg_cost_bdt: 180,
        short_note: 'Local snacks near Jasimuddin Museum at Ambikapur.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Faridpur New Market / Mujib Sarak',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1600,
        why_stay_here: 'Best transit access to River Research Institute & Ambikapur.',
      },
      {
        area_name: 'Bhanga Express Junction Area',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Convenient for highway/rail commuters via Padma Bridge.',
      },
    ],
  },
  Gopalganj: {
    food_spots: [
      {
        spot_name: 'Tungipara & Gopalganj Post Office More',
        famous_dishes: 'Madhumati River Chingri, Patali Gur Sandesh, Deshi Duck Curry',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 230,
        short_note: 'Homestyle rural fish curries and local dairy sweets.',
      },
      {
        spot_name: 'Chapra / Beel Route Food Stops',
        famous_dishes: 'Koi/Shing Fish Curry, Khichuri, Fresh Jaggery Sweets',
        meal_type: 'Lunch',
        avg_cost_bdt: 200,
        short_note: 'Simple clean village meals while exploring Ulpur & Barni Baor.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Gopalganj Sadar (Chowrongi Area)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1600,
        why_stay_here: 'Cleanest town hotels and easy local transport to Tungipara & Ulpur.',
      },
      {
        area_name: 'Tungipara Bypass',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1200,
        why_stay_here: 'Budget guesthouses close to historical heritage grounds.',
      },
    ],
  },
  Madaripur: {
    food_spots: [
      {
        spot_name: 'Puran Bazar & Charmuguria Market',
        famous_dishes: 'Madaripur Nolen Gur Rasgolla, Arial Khan River Fish',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 210,
        short_note: 'Try local rasgolla soaked in fresh winter date-palm syrup.',
      },
      {
        spot_name: 'Shakuni Lake Promenade Stalls',
        famous_dishes: 'Chotpoti, Fuchka, Grilled Kebabs & Milk Tea',
        meal_type: 'Evening/Snacks',
        avg_cost_bdt: 160,
        short_note: 'Lively evening lakeside snack culture in town center.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Madaripur Sadar (Shakuni Lake Front)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Scenic central stay walking distance from Shakuni Lake and Charmuguria.',
      },
      {
        area_name: 'Mustafapur Bus Junction',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1200,
        why_stay_here: 'Fast highway access to Dhaka & Barishal coaches.',
      },
    ],
  },
  Rajbari: {
    food_spots: [
      {
        spot_name: 'Goalanda Daulatdia Ghat Stalls',
        famous_dishes: 'Padma Hilsa Roast, Fresh Chingri, Hot Rice & Dal',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 260,
        short_note: 'Famous river ferry ghat stop serving freshly caught Padma fish.',
      },
      {
        spot_name: 'Rajbari Railgate Sweet Market',
        famous_dishes: 'Rajbari Chamcham, Date-Palm Molasses Sweets, Kachori',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 160,
        short_note: 'Classic morning breakfast & sweets near Rajbari Station.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Rajbari Sadar (Main Road)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Direct local access to Godar Bazar Padma embankment and Railgate.',
      },
      {
        area_name: 'Goalanda Transit Area',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1700,
        why_stay_here: 'Useful base if combining river crossing with Padma river trips.',
      },
    ],
  },
  Shariatpur: {
    food_spots: [
      {
        spot_name: 'Zajira Ghat & Palong Bazar',
        famous_dishes: 'Bibikhana Pitha, Shorshe Ilish, Padma Pangash Curry',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 240,
        short_note: 'Rich coconut-milk Bibikhana Pitha is a local festive specialty.',
      },
      {
        spot_name: 'Naria Riverside Eateries',
        famous_dishes: 'Grilled River Fish, Bhuna Khichuri, Deshi Sweets',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 200,
        short_note: 'Near Fateh Jangpur Fort and Kartikpur heritage village.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Palong / Shariatpur Sadar',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Central hub for CNG access to Kartikpur & Rudrakar Temple.',
      },
      {
        area_name: 'Zajira Padma Approach Zone',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1900,
        why_stay_here: 'Easy access to Padma Bridge approach and riverside views.',
      },
    ],
  },
  Chattogram: {
    food_spots: [
      {
        spot_name: 'GEC Circle / Mejban Ghar & Station Road',
        famous_dishes: 'Authentic Chattogram Mezbani Beef, Kala Bhuna, Chana Dal',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 380,
        short_note: 'Never leave Chattogram without trying slow-cooked Mezbani gosht and Kala Bhuna.',
      },
      {
        spot_name: 'Patenga Sea Beach Evening Stalls',
        famous_dishes: 'Crispy Sea Crab Fry, Spiced Piyaju, Coconut Water',
        meal_type: 'Evening/Snacks',
        avg_cost_bdt: 220,
        short_note: 'Enjoy hot fried sea snacks watching Bay of Bengal ships at sunset.',
      },
    ],
    stay_areas: [
      {
        area_name: 'GEC Circle / Nasirabad',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 3400,
        why_stay_here: 'Modern city hub close to Foy\'s Lake, top restaurants, and Airport/Rail routes.',
      },
      {
        area_name: 'Agrabad / Station Road',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 2200,
        why_stay_here: 'Quick transit to Chattogram Railway Station, War Cemetery, and Patenga.',
      },
    ],
  },
  "Cox's Bazar": {
    food_spots: [
      {
        spot_name: 'Kolatoli Marine Drive Seafood Row',
        famous_dishes: 'Grilled Rupchanda, Loitta Fry, Coral Fish Curry, Shutki Bhorta',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 420,
        short_note: 'Pick fresh sea fish directly at local diners; ask prices per 100g before grilling.',
      },
      {
        spot_name: 'Burmese Market & Sugandha Point',
        famous_dishes: 'Burmese Achar, Coconut Pitha, Dry Fish (Shutki), Mango Pickles',
        meal_type: 'Snacks',
        avg_cost_bdt: 200,
        short_note: 'Evening walk for local snacks, Rakhine textiles, and dry seafood packs.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Kolatoli Point / Hotel-Motel Zone',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 4000,
        why_stay_here: 'Central tourism zone near bus drop-off, seafood diners, and beach access.',
      },
      {
        area_name: 'Sugandha & Laboni Beach Front',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 2600,
        why_stay_here: 'Walkable directly onto the main sunset shoreline and Burmese Market.',
      },
      {
        area_name: 'Inani Beach / Marine Drive South',
        budget_tier: 'Premium',
        avg_room_rate_bdt: 6800,
        why_stay_here: 'Quiet eco-resorts away from city beach crowds.',
      },
    ],
  },
  Bandarban: {
    food_spots: [
      {
        spot_name: 'Bandarban Sadar Chawk & Marma Bazar',
        famous_dishes: 'Bamboo Chicken Biryani, Hill Bamboo Shoots (Bashkorol), Mundi Noodles',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 320,
        short_note: 'Authentic indigenous Marma/Bawm flavors alongside standard Bengali rice meals.',
      },
      {
        spot_name: 'Nilgiri / Chimbuk Hilltop Canteens',
        famous_dishes: 'Hill Papaya, Sweet Dragon Fruit, Hot Milk Coffee & Khichuri',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 220,
        short_note: 'Fresh seasonal mountain fruits sold along Chimbuk Road stalls.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Bandarban Sadar (Sangu Riverside)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2600,
        why_stay_here: 'Easiest hub for hiring Chander Gari jeeps for Nilgiri, Shoilo Propat & Buddha Dhatu Jadi.',
      },
      {
        area_name: 'Meghla / Nilachal Hill Resorts',
        budget_tier: 'Premium',
        avg_room_rate_bdt: 4500,
        why_stay_here: 'Panoramic hilltop cottages overlooking morning clouds.',
      },
    ],
  },
  Brahmanbaria: {
    food_spots: [
      {
        spot_name: 'T.A. Road & Anandabazar Sweet Lane',
        famous_dishes: 'Matka Chhana Sweets, Titas River Fish Curry, Jhal Morog',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 220,
        short_note: 'Famous centuries-old chhanamukhi sweets right near T.A. Road.',
      },
      {
        spot_name: 'Akhaura / Sarail Highway Diners',
        famous_dishes: 'Sarail Spicy Beef, Bhuna Khichuri, Curd',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 240,
        short_note: 'Great meal stop when visiting Arifail Mosque in Sarail.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Brahmanbaria Sadar (Kautali / Station Road)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1600,
        why_stay_here: 'Walking distance to Brahmanbaria Station and Kalibari Heritage sites.',
      },
      {
        area_name: 'Ashuganj Ghat Zone',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Good transit hub overlooking the Meghna River bridge.',
      },
    ],
  },
  Chandpur: {
    food_spots: [
      {
        spot_name: 'Boro Station Molhead & Launch Ghat Hotels',
        famous_dishes: 'Authentic Chandpur Padma-Meghna Hilsa Fry, Ilish Paturi, Bhorta',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 340,
        short_note: 'Fresh river hilsa cooked right beside the three-river Mohona confluence.',
      },
      {
        spot_name: 'Kalibari / New Market Town Shops',
        famous_dishes: 'Matir Hari Doi, Chomchom, Hilsa Eggs Fry',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 180,
        short_note: 'Morning sweet stops within walking distance of Launch Ghat.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Kalibari / Station Road (Near Molhead)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1600,
        why_stay_here: '5 minutes by rickshaw from both Launch Terminal and Molhead.',
      },
      {
        area_name: 'Hajiganj / Kachua Road',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Useful if planning morning visits to Hajiganj Boro Masjid.',
      },
    ],
  },
  Cumilla: {
    food_spots: [
      {
        spot_name: 'Manoharpur / Kandirpar Sweet Hub',
        famous_dishes: 'Matribhandar Original Roshmalai, Traditional Chomchom',
        meal_type: 'Snacks/Breakfast',
        avg_cost_bdt: 200,
        short_note: 'Look for original Manoharpur outlets around Kandirpar for authentic Roshmalai.',
      },
      {
        spot_name: 'Kotbari Road & Dharmasagar Corner Hotels',
        famous_dishes: 'Bhorta-Dal Platters, Grilled Chicken, Lalmai Hill Tea',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 260,
        short_note: 'Clean family dining between Shalban Vihara, Mainamati, and town.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Kandirpar / Town Hall Zone',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2000,
        why_stay_here: 'Walking distance to Dharmasagar Dighi, Khadi shops, and Roshmalai street.',
      },
      {
        area_name: 'Kotbari / BARD Campus Side',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Green tranquil surroundings right beside Shalban Vihara & Mainamati.',
      },
    ],
  },
  Feni: {
    food_spots: [
      {
        spot_name: 'Trunk Road & Raja Jhigir Dighi Area',
        famous_dishes: 'Feni Mollar Peda, Mahipal Spicy Beef, Nolen Gur Pitha',
        meal_type: 'Snacks/Dinner',
        avg_cost_bdt: 220,
        short_note: 'Local peda sweets and bustling evening eateries around Trunk Road.',
      },
      {
        spot_name: 'Bijoy Singh Dighi Park Stalls',
        famous_dishes: 'Jhalmuri, Grilled Corn, Hot Tea & Local Snacks',
        meal_type: 'Evening/Snacks',
        avg_cost_bdt: 150,
        short_note: 'Relaxed lakeside snacks on pleasant afternoons.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Trunk Road / Feni Sadar',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1600,
        why_stay_here: 'Steps from Raja Jhigir Dighi and main rail/bus links.',
      },
      {
        area_name: 'Mahipal Highway Hub',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Quick bus interchange access along Dhaka–Chattogram Highway.',
      },
    ],
  },
  Khagrachhari: {
    food_spots: [
      {
        spot_name: 'Shapla Chattar & Pankhaiya Para',
        famous_dishes: 'Chakma Bamboo Shoot Curry, Hebang Grilled Chicken, Hill Rice',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 280,
        short_note: 'Order ethnic Chakma & Tripura platters cooked with aromatic hill herbs.',
      },
      {
        spot_name: 'Alutila Cave Approach Stalls',
        famous_dishes: 'Sweet Hill Pineapples, Papaya, Fresh Bamboo-Brewed Tea',
        meal_type: 'Snacks',
        avg_cost_bdt: 150,
        short_note: 'Refreshing local fruits right after touring Alutila Cave & Risang Waterfall.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Shapla Chattar (Khagrachhari Town)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2200,
        why_stay_here: 'Main town hub with Parjatan Motel and early jeeps to Sajek & Alutila.',
      },
      {
        area_name: 'Zero Mile / Parjatan Hill Belt',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1700,
        why_stay_here: 'Quiet hill-edge guesthouses overlooking Chengi Valley.',
      },
    ],
  },
  Lakshmipur: {
    food_spots: [
      {
        spot_name: 'Lakshmipur Bazar & Alexander Char',
        famous_dishes: 'Meghna Fresh Hilsa & Koral Curry, Coconut Pitha, Buffalo Curd',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 240,
        short_note: 'Enjoy rich buffalo-milk curd and river fish near Meghna banks.',
      },
      {
        spot_name: 'Raipur & Dalal Bazar Shops',
        famous_dishes: 'Dalal Bazar Misti, Coconut Naru, Betel-leaf Specialties',
        meal_type: 'Snacks',
        avg_cost_bdt: 150,
        short_note: 'Heritage village market snacks near Dalal Bazar Zamindar Bari.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Lakshmipur Sadar (Jhumur Terminal Area)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Easy auto routes toward Dalal Bazar, Raipur, and Ramgati.',
      },
      {
        area_name: 'Alexander / Ramgati Ghat',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1200,
        why_stay_here: 'Basic local guesthouses for sunrise Meghna char exploration.',
      },
    ],
  },
  Noakhali: {
    food_spots: [
      {
        spot_name: 'Maijdee Court & Chawmuhani Market',
        famous_dishes: 'Kholaza Pitha, Narkel Naru, Bhapa Pitha, Meghna Duck-Hilsa Curry',
        meal_type: 'Breakfast/Dinner',
        avg_cost_bdt: 240,
        short_note: 'Noakhali is famed across Bangladesh for thin crispy Kholaza rice pitha with duck curry.',
      },
      {
        spot_name: 'Nijhum Dwip Char Osman Bazar',
        famous_dishes: 'Fresh Mangrove Sea Fish, Spicy Shutki, Deshi Chicken & Khichuri',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 260,
        short_note: 'Simple family-run island kitchens cook fresh daily catch.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Maijdee Town Center',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1600,
        why_stay_here: 'Cleanest urban stays near Gandhi Ashram and Chawmuhani.',
      },
      {
        area_name: 'Nijhum Dwip Namar Bazar',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Island cottages near deer sanctuary trails (if visiting Nijhum Dwip).',
      },
    ],
  },
  'Sajek Valley': {
    food_spots: [
      {
        spot_name: 'Ruilui Para & Helipad Bamboo Kitchens',
        famous_dishes: 'Bamboo-Cooked Chicken (Bamboo Chicken), Hill Khichuri, Egg Bhorta',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 340,
        short_note: 'Pre-order Bamboo Chicken by afternoon so resorts prepare it fresh over woodfire for dinner.',
      },
      {
        spot_name: 'Konglak Para Sunrise Tea Huts',
        famous_dishes: 'Hot Milk Tea, Steamed Corn, Hill Banana & Noodles',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 120,
        short_note: 'Warm breakfast atop Konglak Hill overlooking the cloud sea at 6:00 AM.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Ruilui Para Ridge Resorts',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 3500,
        why_stay_here: 'East-facing wooden balcony cottages opening straight onto sunrise clouds.',
      },
      {
        area_name: 'Konglak Hill Eco-Cottages',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 2400,
        why_stay_here: 'Quieter hillside rooms closer to Konglak summit trail.',
      },
    ],
  },
  Sylhet: {
    food_spots: [
      {
        spot_name: 'Zindabazar (Panshi / Pach Bhai / Woondaal Belt)',
        famous_dishes: 'Beef & Duck with Shatkora (Wild Citrus), Seven-Spice Akhni, Khichuri',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 340,
        short_note: 'Iconic Sylheti dining corridor offering 20+ traditional bhorta and shatkora curries.',
      },
      {
        spot_name: 'Dargah Gate & Malnichhara Tea Stalls',
        famous_dishes: 'Akhni Polao, Hot Ginger Cha, Hand-rolled Bakarkhani',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 180,
        short_note: 'Historic morning/evening hangout steps from Shah Jalal Shrine.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Zindabazar / Dargah Gate',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2800,
        why_stay_here: 'Heart of Sylhet close to famous restaurants and CNGs for Ratargul/Jaflong.',
      },
      {
        area_name: 'Amberkhana / Subhanighat',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1900,
        why_stay_here: 'Quick airport road & Jaflong highway exit access.',
      },
    ],
  },
  Sreemangal: {
    food_spots: [
      {
        spot_name: 'Nilkantha Tea Cabin & BTRI Road',
        famous_dishes: 'Signature 7-Layer Tea (Shatrong Cha), Lemon Tea, Tea-Leaf Bhorta',
        meal_type: 'Snacks',
        avg_cost_bdt: 150,
        short_note: 'Try the famous layered tea alongside Manipuri snacks near Lawachara.',
      },
      {
        spot_name: 'Station Road & Moulvibazar Road Diners',
        famous_dishes: 'Bamboo Shoot & Shutki Platters, Manipuri Rice Meals, Shatkora Beef',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 300,
        short_note: 'Hearty dining after full-day cycling or trekking in Lawachara & Baikka Beel.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Grand Sultan / Tea Estate Eco-Cottages',
        budget_tier: 'Premium',
        avg_room_rate_bdt: 5200,
        why_stay_here: 'Quiet cottages surrounded directly by misty tea slopes and Lawachara trees.',
      },
      {
        area_name: 'Sreemangal Station / Choumuhana Center',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1800,
        why_stay_here: 'Budget-friendly hotels steps from rail station & Baikka Beel CNG stands.',
      },
    ],
  },
  Habiganj: {
    food_spots: [
      {
        spot_name: 'Habiganj Town & Shaistaganj Junction',
        famous_dishes: 'Shatkora Duck Curry, Poda Mishti, Haor Fresh Fish Bhuna',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 250,
        short_note: 'Traditional Sylheti-flavored meals before heading into Satchari/Rema-Kalenga forests.',
      },
      {
        spot_name: 'Bahubal / Madhabpur Highway Resorts',
        famous_dishes: 'Tea-Garden Breakfasts, Khichuri, Tandoori & Deshi Snacks',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 280,
        short_note: 'Relaxed stopovers near Satchari National Park and tea gardens.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Habiganj Sadar / Town Center',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Practical town stays with CNG connections to Shankarpasha & Satchari.',
      },
      {
        area_name: 'Bahubal Eco-Resort Zone',
        budget_tier: 'Premium',
        avg_room_rate_bdt: 5500,
        why_stay_here: 'Hill-forest resorts nestled right along the Sylhet tea corridor.',
      },
    ],
  },
  Sunamganj: {
    food_spots: [
      {
        spot_name: 'Traffic Point & Old Bus Stand (Sunamganj)',
        famous_dishes: 'Deshbandhu Sweets, Haor Aair & Boal Fish Curry, Duck Roast',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 280,
        short_note: 'Stock up on sweets and hearty breakfasts before heading to Tanguar Haor boats.',
      },
      {
        spot_name: 'Tahirpur / Tekerghat Lakeside Stalls',
        famous_dishes: 'Freshly Caught Haor Fried Fish, Bhuna Khichuri, Hot Tea',
        meal_type: 'Breakfast/Lunch',
        avg_cost_bdt: 240,
        short_note: 'Scenic lunch looking across Niladri limestone quarry lake & Meghalaya hills.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Sunamganj Sadar (Station / Surma Bank)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1900,
        why_stay_here: 'Cleanest town base for catching early bikes/boats to Tahirpur & Hasnan Raja Museum.',
      },
      {
        area_name: 'Tekerghat / Tanguar Haor Houseboats',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 3200,
        why_stay_here: 'Overnight houseboat cabins on the wetland under star-filled skies.',
      },
    ],
  },
  Barishal: {
    food_spots: [
      {
        spot_name: 'Sadar Road & Launch Ghat Area (Barishal)',
        famous_dishes: 'Kirtankhola Hilsa Fry, Coconut Kheer, Traditional Amra & Guava Treats',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 280,
        short_note: 'Enjoy fresh southern hilsa and sweet coconut desserts near Sadar Road.',
      },
      {
        spot_name: 'Bells Park & Guthia Road Stalls',
        famous_dishes: 'Malar Pitha, Chotpoti, Fresh Green Coconut',
        meal_type: 'Snacks',
        avg_cost_bdt: 140,
        short_note: 'Evening breeze snacks after visiting Guthia Mosque & Durga Sagar Dighi.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Sadar Road / Launch Ghat Zone',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2000,
        why_stay_here: '5-minute walk from Barishal Launch Terminal with best city hotel options.',
      },
      {
        area_name: 'Nathullabad Bus Stand Area',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Ideal for morning buses onward to Kuakata, Guthia, or Swarupkathi.',
      },
    ],
  },
  Barguna: {
    food_spots: [
      {
        spot_name: 'Barguna Sadar Bazar & Taltoli Ghat',
        famous_dishes: 'Chuiya Pitha, Cheba Pitha, Payra River Hilsa & Koral Curry',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 230,
        short_note: 'Try local southern handmade pithas and fresh coastal river fish.',
      },
      {
        spot_name: 'Haringhata Eco-Forest Roadside Shops',
        famous_dishes: 'Fresh Coconut Water, Banana Pitha, Rice & Fish Platters',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 180,
        short_note: 'Refreshments near Haringhata forest & Shubho Sandhya Beach.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Barguna Town Center',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Main base with Easy-Bikes toward Patharghata & Taltoli.',
      },
      {
        area_name: 'Taltoli / Patharghata Eco-Stays',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2000,
        why_stay_here: 'Closer to Haringhata mangrove trail and Tengragiri wildlife sanctuary.',
      },
    ],
  },
  Bhola: {
    food_spots: [
      {
        spot_name: 'Bhola Sadar Bangla Bazar & Kheyaghat',
        famous_dishes: 'Mahisher Dudher Doi (Buffalo Milk Curd), Meghna Fresh Hilsa',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 240,
        short_note: 'Bhola is famous nationwide for thick clay-pot buffalo milk curd — eat with warm rice or gur.',
      },
      {
        spot_name: 'Char Kukri Mukri Island Kitchens',
        famous_dishes: 'Island Sea Crab, Deshi Duck Curry, Fresh Coconut',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 220,
        short_note: 'Home-style island meals arranged near the Char Kukri Mukri forest office.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Bhola Sadar (Kalibari Road)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1600,
        why_stay_here: 'Easy transit from Ilisha/Bhola Launch Ghat.',
      },
      {
        area_name: 'Char Fasson / Char Kukri Mukri Rest House',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Convenient overnight stay for Tarua Beach & mangrove boat excursions.',
      },
    ],
  },
  Jhalokathi: {
    food_spots: [
      {
        spot_name: 'Bhimruli Floating Guava Market Boat Stalls',
        famous_dishes: 'Fresh Monsoon Guava, Amra Pickles, Sweet Puffed Rice (Muri) & Gur',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 130,
        short_note: 'Buy guavas and hog plums straight from wooden country boats on the canal.',
      },
      {
        spot_name: 'Jhalokathi Town Launch Ghat',
        famous_dishes: 'Sugandha River Fish Curry, Hand-Beaten Chira & Curd',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 220,
        short_note: 'Clean Bengali meals near Kirtipasha and Shitolpati artisan villages.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Jhalokathi Sadar (Station / College Road)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: '15–20 minutes by auto-rickshaw to Bhimruli canals and Kirtipasha.',
      },
      {
        area_name: 'Barishal Sadar Base (35 min away)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2000,
        why_stay_here: 'Optional higher-comfort base if combining Barishal + Bhimruli day trip.',
      },
    ],
  },
  Kuakata: {
    food_spots: [
      {
        spot_name: 'Kuakata Zero Point Seafood & BBQ Row',
        famous_dishes: 'Fresh Grilled Red Snapper, Tiger Prawns, Crab Roast, Loitta Fry',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 350,
        short_note: 'Evenings come alive along the beachfront BBQ stalls — negotiate fresh fish prices up front.',
      },
      {
        spot_name: 'Rakhaine Market & Keranipara',
        famous_dishes: 'Rakhaine Pitha, Coconut Water, Sea-fish Bhorta Meals',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 180,
        short_note: 'Try local snacks while browsing Rakhaine handicrafts near Misripara.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Kuakata Zero Point / Beach Road',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2500,
        why_stay_here: 'Steps from sunrise/sunset shoreline, seafood stalls, and motorbikes for Gangamati.',
      },
      {
        area_name: 'Leburchar / Outer Beach Cottages',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1600,
        why_stay_here: 'Budget-friendly rooms quieter than Zero Point.',
      },
    ],
  },
  Pirojpur: {
    food_spots: [
      {
        spot_name: 'Swarupkathi / Kuriana Floating Market',
        famous_dishes: 'Fresh Kuriana Guava, Hog Plum (Amra) Bhorta, Canal Fish Rice',
        meal_type: 'Breakfast/Lunch',
        avg_cost_bdt: 200,
        short_note: 'Peak floating market runs July–September around Atghar-Kuriana canals.',
      },
      {
        spot_name: 'Pirojpur Sadar Town Market',
        famous_dishes: 'Baleshwar River Fish Curry, Date-Palm Molasses Pitha, Sweets',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 220,
        short_note: 'Simple riverside dining near Rayerkathi Palace.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Pirojpur Sadar (Bazar Road)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Central hub for Rayerkathi Zamindar Bari and highway transport.',
      },
      {
        area_name: 'Swarupkathi (Nesarabad) Canal Zone',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Early morning boat embarkation right into Kuriana guava canals.',
      },
    ],
  },
  Khulna: {
    food_spots: [
      {
        spot_name: 'Chuknagar / Zero Point & Royal More Food Hub',
        famous_dishes: 'Authentic Chui Jhal Mutton & Beef, Chingri Malai Curry, Sandesh',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 320,
        short_note: 'Chuknagar (Abbas Hotel) and Zero Point spots are famous across BD for aromatic Chui Jhal.',
      },
      {
        spot_name: 'Shib Bari More & Khalishpur Evening Stalls',
        famous_dishes: 'Rupsha Fried River Fish, Grill & Paratha, Shatkhira Ghee Sweets',
        meal_type: 'Dinner/Snacks',
        avg_cost_bdt: 240,
        short_note: 'Vibrant central intersection great for clean family dinners and late snacks.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Shib Bari More / KDA Avenue',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2500,
        why_stay_here: 'Heart of Khulna; fast access to Railway Station, Rupsha Ghat & Boro Bazar.',
      },
      {
        area_name: 'Sonadanga Terminal / Lower Jessore Road',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1700,
        why_stay_here: 'Convenient for bus arrivals and morning rides toward Fultala or Bagerhat.',
      },
    ],
  },
  Sundarbans: {
    food_spots: [
      {
        spot_name: 'Tour Vessel Galley & Mongla Waterfront',
        famous_dishes: 'Fresh Sundarban Honey Tea, Bhuna Khichuri, Bagda Prawn & Bhetki Fish',
        meal_type: 'All Meals',
        avg_cost_bdt: 450,
        short_note: 'Inside the mangrove forest, multi-day boat packages include 3 freshly cooked meals + evening snacks.',
      },
      {
        spot_name: 'Karamjal & Mongla Port Eateries',
        famous_dishes: 'Prawn Malai Curry, Mangrove Mud Crab, Plain Rice & Bhorta',
        meal_type: 'Lunch',
        avg_cost_bdt: 300,
        short_note: 'Local dining near Mongla Jetty before boarding trawlers to Karamjal/Harbaria.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Overnight Tourist Vessel Cabins (Khulna/Mongla)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 4500,
        why_stay_here: 'Safest & primary way to sleep near Katka/Kochikhali inside the forest.',
      },
      {
        area_name: 'Mongla Port / Fringe Eco-Cottages',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 2200,
        why_stay_here: 'Best shore base for single-day Karamjal & Harbaria eco-tours.',
      },
    ],
  },
  Chuadanga: {
    food_spots: [
      {
        spot_name: 'Boro Bazar & Carew Estate Gate Area',
        famous_dishes: 'Shahi Jilapi, Winter Khejur Gur Pitha, Deshi Chicken Curry',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 200,
        short_note: 'Visit historic Chuadanga town sweet shops and winter molasses markets.',
      },
      {
        spot_name: 'Station Road Local Tea & Dinner Hubs',
        famous_dishes: 'Bengali Fish Thali, Chhana Sandesh, Hot Cha',
        meal_type: 'Dinner',
        avg_cost_bdt: 190,
        short_note: 'Steps from Chuadanga Rail Station.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Chuadanga Sadar (Academy / Station Road)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Central base for Darshana Carew & Co. and local heritage stops.',
      },
      {
        area_name: 'Darshana Junction Zone',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1200,
        why_stay_here: 'Quick rail/road access if touring western border sites.',
      },
    ],
  },
  Jashore: {
    food_spots: [
      {
        spot_name: 'Chachra & Daratana (Jashore Town)',
        famous_dishes: 'Jashore Patali Gur & Nolen Payesh, Jamrul, Jamtolar Misti Sandesh',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 240,
        short_note: 'Don\'t miss Jamtolar famous soft roshogolla and fresh date-palm patali sweets.',
      },
      {
        spot_name: 'Keshabpur / Sagordari Roadside Hotels',
        famous_dishes: 'Kopotakkho River Fish, Deshi Polao, Bhorta',
        meal_type: 'Lunch',
        avg_cost_bdt: 220,
        short_note: 'Good stop while visiting Michael Madhusudan Dutt\'s Sagordari.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Daratana / M.K. Road (Jashore Center)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1900,
        why_stay_here: 'Central city hotels near airport, rail station & Collectorate Park.',
      },
      {
        area_name: 'Monihar Bus Terminal Area',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Easy buses to Khulna, Benapole, or Sagordari.',
      },
    ],
  },
  Jhenaidah: {
    food_spots: [
      {
        spot_name: 'Garaganj & Paira Chattar (Jhenaidah)',
        famous_dishes: 'Garaganj Spicy Kala Bhuna, Chhana Sandesh, Doi',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 240,
        short_note: 'Garaganj market along the Jhenaidah-Kushtia road is famous for tender Kala Bhuna.',
      },
      {
        spot_name: 'Kaliganj / Barobazar Roadside Eateries',
        famous_dishes: 'Bengali Thali, Fried Koi Fish, Seasonal Mango Lassi',
        meal_type: 'Lunch',
        avg_cost_bdt: 190,
        short_note: 'Near the Sultanate archaeological mosques of Barobazar.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Paira Chattar / Jhenaidah Town',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Easy access to Jorh Bangla Park, Barobazar & Miabari.',
      },
      {
        area_name: 'Kaliganj Highway Belt',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1200,
        why_stay_here: 'Quick route toward Barobazar heritage complex.',
      },
    ],
  },
  Kushtia: {
    food_spots: [
      {
        spot_name: 'NS Road & Mazampur Gate (Kushtia Town)',
        famous_dishes: 'Famous Til-er Khaja (Sesame Khaja), Kulhati Sweets, Kulfi Malaikari',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 220,
        short_note: 'Pick up packs of crisp sesame Til-er Khaja from heritage sweet makers on NS Road.',
      },
      {
        spot_name: 'Chheuria Akhra & Shilaidaha Stalls',
        famous_dishes: 'Village Bhorta-Rice Meals, Tea, Roasted Peanuts & Khichuri',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 180,
        short_note: 'Simple soulful meals around Lalon Saiji Akhra & Tagore\'s Kuthibari.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Mazampur Gate / NS Road',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1700,
        why_stay_here: '10 minutes from Lalon Shah Akhra; easy Easy-Bike to Shilaidaha Kuthibari.',
      },
      {
        area_name: 'Kumarkhali / Shilaidaha Road',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Quiet countryside guesthouses near Kuthibari & Lalon Bridge.',
      },
    ],
  },
  Magura: {
    food_spots: [
      {
        spot_name: 'Magura Choungi More & New Market',
        famous_dishes: 'Traditional Rasgulla, Nabaganga River Fish, Chhana Pitha',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 200,
        short_note: 'Friendly town hotels serving fresh river fish and milk sweets.',
      },
      {
        spot_name: 'Sripur / Mohammadpur Local Markets',
        famous_dishes: 'Panta-Bhorta, Seasonal Palm Jaggery Sweets',
        meal_type: 'Breakfast/Lunch',
        avg_cost_bdt: 170,
        short_note: 'Stopovers when exploring Raja Sitaram Roy Palace ruins.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Magura Sadar (Dhaka Road / Vaina More)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Easy bus arrival & local transport toward Sripur Zamindar Bari.',
      },
      {
        area_name: 'Madhumati Riverside / Mohammadpur Route',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1200,
        why_stay_here: 'Closer to Raja Sitaram Palace & Madhumati ghats.',
      },
    ],
  },
  Meherpur: {
    food_spots: [
      {
        spot_name: 'Meherpur Boro Bazar Sweet Shops',
        famous_dishes: 'Historic Sabitri Mishti, Roshokodombo, Chhana Payes',
        meal_type: 'Snacks/Breakfast',
        avg_cost_bdt: 180,
        short_note: 'Meherpur\'s century-old Sabitri sweet is famous for staying fresh without preservatives.',
      },
      {
        spot_name: 'Mujibnagar Complex Roadside Diners',
        famous_dishes: 'Deshi Chicken Curry, River Fish, Bengali Rice Platters',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 220,
        short_note: 'Convenient family meals outside Mujibnagar Memorial Complex.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Meherpur Town (Hotel Bazar)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: '25 minutes by auto/CNG from Mujibnagar & Amjhupi Kuthibari.',
      },
      {
        area_name: 'Mujibnagar Rest House Belt',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Peaceful mango-orchard setting beside the historic memorial.',
      },
    ],
  },
  Narail: {
    food_spots: [
      {
        spot_name: 'Rupganj Bazar & Chitra Ghat (Narail)',
        famous_dishes: 'Pera Mishti, Chitra River Shrimp Curry, Nolen Gur Sandesh',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 210,
        short_note: 'Fresh river prawns and traditional sweet stalls along Rupganj.',
      },
      {
        spot_name: 'Niribili Picnic Spot / Lohagara Stalls',
        famous_dishes: 'Deshi Pitha, Warm Tea, Rice & Duck Bhuna',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 180,
        short_note: 'Relaxed local eateries near S.M. Sultan Complex & Chitra Park.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Narail Sadar (Rupganj / Court Area)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Walking distance to Chitra River and S.M. Sultan Memorial Complex.',
      },
      {
        area_name: 'Lohagara / Kalna Ferry Corridor',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Direct Padma-Bridge approach link to Dhaka & Jashore.',
      },
    ],
  },
  Satkhira: {
    food_spots: [
      {
        spot_name: 'Satkhira Boro Bazar & Paka Pool',
        famous_dishes: 'Gawa Ghee Sandesh, Sundarban Wild Honey, Bagda Shrimp Curry',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 240,
        short_note: 'Famous across Khulna division for creamy pure-ghee Sandesh and fresh prawns.',
      },
      {
        spot_name: 'Munshiganj / Shyamnagar Mangrove Gate',
        famous_dishes: 'River Bhetki Curry, Honey-Laced Tea, Country Fish Fry',
        meal_type: 'Lunch',
        avg_cost_bdt: 230,
        short_note: 'Meals before heading out toward Kalagachia Mangrove Eco-Park.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Satkhira Sadar (Mozaffar Garden Route)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1700,
        why_stay_here: 'Comfortable town stays close to Mozaffar Garden & sweets markets.',
      },
      {
        area_name: 'Shyamnagar / Munshiganj Eco-Resorts',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2200,
        why_stay_here: 'Gateway cottages right on the edge of the western Sundarbans.',
      },
    ],
  },
  Bogura: {
    food_spots: [
      {
        spot_name: 'Satmatha More (Asia Sweetmeat / Akbaria Belt)',
        famous_dishes: 'Original Bogurar Doi (Clay-pot Sweet Yogurt), Akbaria Tehari, Chana Bhuna',
        meal_type: 'All Meals',
        avg_cost_bdt: 280,
        short_note: 'Satmatha is the culinary heart of Bogura; pick clay-pot Shahi Doi before departing.',
      },
      {
        spot_name: 'Mahasthangarh Gate Market',
        famous_dishes: 'Mahasthan famous Kotkoti (crunchy sweet), Hot Khichuri',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 150,
        short_note: 'Pack bags of crispy historic Kotkoti biscuits outside Mahasthangarh Citadel.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Satmatha / Sherpur Road',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2100,
        why_stay_here: 'Central hub walking distance to Doi shops & Nawab Bari; 25 min to Mahasthangarh.',
      },
      {
        area_name: 'Banani / Momo Inn Resort Corridor',
        budget_tier: 'Premium',
        avg_room_rate_bdt: 4800,
        why_stay_here: 'Luxury resort amenities right off the Dhaka–Rangpur highway.',
      },
    ],
  },
  Joypurhat: {
    food_spots: [
      {
        spot_name: 'Joypurhat Sadar Bazar & Zero Point',
        famous_dishes: 'Latiraj Kachu (Taro Stems) Curry, Deshi Pitha, Bogura-style Doi',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 210,
        short_note: 'Regionally renowned for tender Latiraj taro dishes and simple North Bengal curries.',
      },
      {
        spot_name: 'Kalai & Panchbibi Local Stalls',
        famous_dishes: 'Kalai Ruti, Mustard Bhorta, Hot Cha',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 150,
        short_note: 'Great rustic stop en route to Nandail Dighi & Hindukasba Mosque.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Joypurhat Station / Zero Point',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Direct train & bus access plus easy rides to Paharpur & Lokma Rajbari.',
      },
      {
        area_name: 'Panchbibi / Highway Guesthouses',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Budget overnight rooms near northern heritage sites.',
      },
    ],
  },
  Naogaon: {
    food_spots: [
      {
        spot_name: 'Tilakpur & Naogaon Chawk Bazar',
        famous_dishes: 'Famous Tilakpur Pera Sandesh, Kalai Ruti, Katari Rice Bhuna',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 220,
        short_note: 'Naogaon\'s Pera Sandesh has been crafted by heritage sweet makers for generations.',
      },
      {
        spot_name: 'Paharpur & Patisar Bazar Eateries',
        famous_dishes: 'Fresh River Fish, Seasonal Amrupali Mango, Deshi Dal-Rice',
        meal_type: 'Lunch',
        avg_cost_bdt: 200,
        short_note: 'Simple fresh lunches right outside Somapura Mahavihara & Patisar Kuthibari.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Naogaon Sadar (Mukti More / Parjatan)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1700,
        why_stay_here: 'Reliable town hotels 45 min from Paharpur and 30 min from Kusumba Mosque.',
      },
      {
        area_name: 'Paharpur Parjatan Motel (Badalgachhi)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Walking distance to UNESCO Somapura Mahavihara for sunrise photos.',
      },
    ],
  },
  Natore: {
    food_spots: [
      {
        spot_name: 'Lal Bazar & Nichabazar Sweet Hub',
        famous_dishes: 'Authentic Natore Kachagolla (Soft Chhana Sweet), Prangon Shahi Doi',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 200,
        short_note: 'Kachagolla is lightest and freshest when bought warm in the morning around Lal Bazar.',
      },
      {
        spot_name: 'Chalan Beel (Singra / Patul Ghat)',
        famous_dishes: 'Chalan Beel Tangra/Koi Fish Curry, Duck Bhuna, Khichuri',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 260,
        short_note: 'Must-try wetland fish dishes right beside Chalan Beel submergible road.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Natore Sadar (Madrasa More / Bonpara Road)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1700,
        why_stay_here: '10 minutes from both Uttara Ganabhaban & Rani Bhabani Palace.',
      },
      {
        area_name: 'Singra / Chalan Beel Edge',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Best access for dawn boat tours across Chalan Beel.',
      },
    ],
  },
  Chapainawabganj: {
    food_spots: [
      {
        spot_name: 'Kansat & Sonamasjid Bazar',
        famous_dishes: 'Fresh Kalai Ruti with Eggplant/Chilli Bhorta, Langra & Fazli Mangoes',
        meal_type: 'Breakfast/Lunch',
        avg_cost_bdt: 180,
        short_note: 'Hand-patted Kalai Ruti with fiery onion-chilli bhorta is the signature North Bengal meal.',
      },
      {
        spot_name: 'Chapai Town Great Eastern / Shibalaya More',
        famous_dishes: 'Shibbari Chamcham, Padma Hilsa, Deshi Duck Curry',
        meal_type: 'Dinner/Snacks',
        avg_cost_bdt: 230,
        short_note: 'Try local mango-season desserts and spicy meat curries in town.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Chapainawabganj Sadar (Shantimore)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1700,
        why_stay_here: 'Central base for CNG trips to Chhota Sona Mosque, Darasbari & Kansat orchards.',
      },
      {
        area_name: 'Kansat / Shibganj Gate',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Closest overnight option to Gaur-era archaeological sites.',
      },
    ],
  },
  Pabna: {
    food_spots: [
      {
        spot_name: 'Abdul Hamid Road & Chawk Bazar (Pabna)',
        famous_dishes: 'Pabna Pantoa Sweet, Pure Ghee & Curd, Padma Fish Platters',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 220,
        short_note: 'Pabna is famous for dairy products (Ghee/Doi) and warm Pantoa sweets.',
      },
      {
        spot_name: 'Pakshi Hardinge Bridge Riverside Stalls',
        famous_dishes: 'Jhalmuri, Fried Padma Puti/Taki Fish, Masala Tea',
        meal_type: 'Evening/Snacks',
        avg_cost_bdt: 160,
        short_note: 'Enjoy river breezes beneath the century-old Hardinge Bridge.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Pabna Town (Abdul Hamid Road)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1700,
        why_stay_here: 'Walking distance to Jor Bangla Temple & Edward College grounds.',
      },
      {
        area_name: 'Ishwardi / Pakshi Resort Zone',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2200,
        why_stay_here: 'Steps from Hardinge Bridge, Lalon Shah Bridge & Ishwardi Rail Junction.',
      },
    ],
  },
  Rajshahi: {
    food_spots: [
      {
        spot_name: 'Shaheb Bazar Zero Point & Padma Par',
        famous_dishes: 'Traditional Kalai Ruti, Padma River Ilish/Rui, Seasonal Fazli Mangoes',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 280,
        short_note: 'Walk Shaheb Bazar to T-Bandh riverbank for sunset Kalai Ruti and grilled snacks.',
      },
      {
        spot_name: 'Puthia Rajbari Gate & Laxmipur Eateries',
        famous_dishes: 'Rajshahi Shahi Mishti, Doi-Chira, Spicy Duck Bhuna',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 200,
        short_note: 'Great refreshment break between Varendra Museum and Puthia temples.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Shaheb Bazar / Padma Par',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2400,
        why_stay_here: 'Scenic riverbank walks, Varendra Museum & Railway Station all within 15 minutes.',
      },
      {
        area_name: 'Upashahar / Laxmipur Hotel Zone',
        budget_tier: 'Premium',
        avg_room_rate_bdt: 3600,
        why_stay_here: 'Quiet residential avenues with modern hotels and easy highway link to Puthia.',
      },
    ],
  },
  Sirajganj: {
    food_spots: [
      {
        spot_name: 'Sirajganj Bazar & Elliot Bridge Corner',
        famous_dishes: 'Jamuna River Boal & Pabo Fish, Chhana Doi, Deshi Khichuri',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 220,
        short_note: 'Fresh Jamuna river fish served near the historic Elliot Bridge promenade.',
      },
      {
        spot_name: 'Hatikumrul / Jamuna Bridge West Highway Stops',
        famous_dishes: 'Deshi Beef Bhuna, Hot Parathas, Sweet Yogurt',
        meal_type: 'Breakfast/Dinner',
        avg_cost_bdt: 240,
        short_note: '24/7 highway travelers\' food courts near Navaratna Temple & China Badh.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Sirajganj Sadar (Station Road)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Close to China Badh, Elliot Bridge & Hard Point Jamuna views.',
      },
      {
        area_name: 'Jamuna Bridge West / Hatikumrul',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2000,
        why_stay_here: 'Easy transit base connecting Shahjadpur Rabindra Kuthibari & Ullapara.',
      },
    ],
  },
  Dinajpur: {
    food_spots: [
      {
        spot_name: 'Bahadur Bazar & Litchi Bagan (Dinajpur)',
        famous_dishes: 'Kataribhog Polao, Deshi Duck Curry, Madhumala Litchi (May-June), Pera',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 260,
        short_note: 'Dinajpur\'s fragrant Kataribhog rice & juicy summer litchis are famous nationwide.',
      },
      {
        spot_name: 'Kantanagar & Ramsagar Park Stalls',
        famous_dishes: 'Alu Vorta, Hot Khichuri, Hand-made Pitha & Tea',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 180,
        short_note: 'Relaxed local meals outside Kantajew Temple & Ramsagar National Park.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Dinajpur Town (Malda Patty / Station Road)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2000,
        why_stay_here: 'Comfortable town stays; quick CNGs north to Kantajew and south to Ramsagar.',
      },
      {
        area_name: 'Shopnopuri Resort Area (Nawabganj)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2500,
        why_stay_here: 'Family-friendly park cottages if focusing on Shopnopuri.',
      },
    ],
  },
  Gaibandha: {
    food_spots: [
      {
        spot_name: 'DB Road & Puratan Bazar (Gaibandha)',
        famous_dishes: 'Famous Gaibandha Roshmanjuri / Roshmalai, Teesta Fish Curry',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 210,
        short_note: 'Gaibandha is the birthplace of Roshmanjuri — creamy miniature chhana balls in thick milk.',
      },
      {
        spot_name: 'Balashighat Riverside Stalls',
        famous_dishes: 'Fresh Fried Jamuna Fish, Spicy Muri, Hot Cha',
        meal_type: 'Snacks',
        avg_cost_bdt: 140,
        short_note: 'Great river breeze snacks while touring Balashighat & Friendship Centre.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Gaibandha Sadar (DB Road)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Walking distance to sweet hubs, SKS Inn & station.',
      },
      {
        area_name: 'Palashbari Highway Junction',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Convenient transit hub toward Bogura or Rangpur.',
      },
    ],
  },
  Kurigram: {
    food_spots: [
      {
        spot_name: 'Kurigram Ghosh Para & College More',
        famous_dishes: 'Bhagyalakshmi Kheermohan, Dharla River Fish Curry, Shidol Bhorta',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 210,
        short_note: 'Authentic northern Kheermohan sweets alongside rustic Dharla river fish dishes.',
      },
      {
        spot_name: 'Chilmari Ghat / Ulipur Stalls',
        famous_dishes: 'Shidol-Chapa Bhorta, Hot Rice, Deshi Chicken',
        meal_type: 'Lunch',
        avg_cost_bdt: 180,
        short_note: 'Traditional riverfront fare near historic Chilmari Port.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Kurigram Sadar (Rajarhat Road)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Cleanest stays for exploring Dharla Bridge, Shahi Mosque & Ulipur.',
      },
      {
        area_name: 'Chilmari / Rajarhat Belt',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1200,
        why_stay_here: 'Budget rest houses closer to char river excursions.',
      },
    ],
  },
  Lalmonirhat: {
    food_spots: [
      {
        spot_name: 'Mission More & Station Road (Lalmonirhat)',
        famous_dishes: 'Teesta River Bairati Fish, Roasted Peanuts, Fresh Sugarcane Juice',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 190,
        short_note: 'Taste crisp northern peanut snacks and refreshing sugarcane juice around town.',
      },
      {
        spot_name: 'Teesta Barrage (Hatibandha) River Stalls',
        famous_dishes: 'Fried Teesta Puti & Tengra Fish, Masala Tea, Khichuri',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 200,
        short_note: 'Dine overlooking the Teesta Barrage gates.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Lalmonirhat Sadar (Mission More)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1600,
        why_stay_here: 'Steps from Rail Station, Airport Heritage Park & Tin Bigha transport.',
      },
      {
        area_name: 'Burimari / Patgram Highway',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Closer overnight option for Tin Bigha Corridor & Teesta Barrage.',
      },
    ],
  },
  Nilphamari: {
    food_spots: [
      {
        spot_name: 'Domar & Nilphamari Boro Bazar',
        famous_dishes: 'Domar-er Sondesh, Palka Vegetable Stew, Deshi Fish Thali',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 190,
        short_note: 'Try crisp northern Sondesh around Domar and warm stews in winter.',
      },
      {
        spot_name: 'Saidpur Town & Chini Mosque Road',
        famous_dishes: 'Saidpuri Beef Kebabs, Bihari Biryani, Lassi & Bakery Sweets',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 250,
        short_note: 'Historic railway town famous for spiced kebabs and parathas near Chini Mosque.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Saidpur Town (Airport / Rail Zone)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1900,
        why_stay_here: 'Best modern hotels in the district; easy visit to Chini Mosque & Nilsagar.',
      },
      {
        area_name: 'Nilphamari Sadar / Chowrangi',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Close to Nilsagar Lake and Teesta Barrage links.',
      },
    ],
  },
  Panchagarh: {
    food_spots: [
      {
        spot_name: 'Tetulia Zero Point & Dakbanglow Stalls',
        famous_dishes: 'Organic Tetulia Tea, Sweet Pineapples, Mountain Paratha & Omelette',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 170,
        short_note: 'Sip freshly brewed Tetulia plains tea watching Kanchenjunga peaks on clear Oct-Nov mornings.',
      },
      {
        spot_name: 'Panchagarh Town Karatoa Bridge Area',
        famous_dishes: 'Karatoa River Fish, Duck Curry, Fresh Plain Rice & Bhorta',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 220,
        short_note: 'Hearty dinners after touring Rocks Museum and Bhitargarh Fort.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Tetulia Bazar / Mahananda Bank',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2000,
        why_stay_here: 'Stay right beside Tetulia Zero Point for 6:00 AM Kanchenjunga visibility.',
      },
      {
        area_name: 'Panchagarh Sadar (Station / Chowrangi)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'More hotel rooms near Bhitargarh, Rocks Museum & Bangla Express rail.',
      },
    ],
  },
  Rangpur: {
    food_spots: [
      {
        spot_name: 'Jahaj Company More & Station Road',
        famous_dishes: 'Haribhanga Mangoes (Summer), Pelka Stew, Crispy Rangpur Singara & Shidol Bhorta',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 240,
        short_note: 'Try northern Pelka leafy stew and authentic Shidol bhorta at town restaurants.',
      },
      {
        spot_name: 'Tajhat Palace & Pairaband Gate Stalls',
        famous_dishes: 'Satranji Market Tea, Muri-Chanachur, Milk Sweets',
        meal_type: 'Snacks',
        avg_cost_bdt: 140,
        short_note: 'Light afternoon snacks while exploring Tajhat Palace.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Jahaj Company More / Medical More',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2200,
        why_stay_here: 'Top urban hotels right between Tajhat Palace, Zoo & Carmichael College.',
      },
      {
        area_name: 'Modern More / Highway Zone',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Fast coach terminal access toward Dinajpur, Bogura & Tetulia.',
      },
    ],
  },
  Thakurgaon: {
    food_spots: [
      {
        spot_name: 'Thakurgaon Choumrasta & Tangon Bank',
        famous_dishes: 'Bogula Pitha, Tangon River Fish, Seasonal Litchi & Pineapple',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 210,
        short_note: 'Traditional northern homemade pitha and rich milk sweets in town.',
      },
      {
        spot_name: 'Baliadangi Surya Puri Orchard Gate',
        famous_dishes: 'Fresh Mango Juice, Village Khichuri, Deshi Egg Curry',
        meal_type: 'Lunch',
        avg_cost_bdt: 180,
        short_note: 'Refreshments near the giant 200-year-old Surya Puri Mango Tree.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Thakurgaon Sadar (Chowrasta)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1700,
        why_stay_here: 'Clean town stays with auto connections to Baliadangi & Haripur Palace.',
      },
      {
        area_name: 'Pirganj / Ranishankail Route',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Closer base if exploring Fun City & Ranishankail Zamindar ruins.',
      },
    ],
  },
  Mymensingh: {
    food_spots: [
      {
        spot_name: 'Muktagachha & Ganginarpar (Mymensingh Town)',
        famous_dishes: 'Legendary Muktagachha Monda, Brahmaputra River Fish, Kacchi',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 240,
        short_note: 'Visit Gopal Pal\'s original Monda shop in Muktagachha or town branches on Ganginarpar.',
      },
      {
        spot_name: 'Shashi Lodge / Zainul Park Riverside Stalls',
        famous_dishes: 'Masala Tea, Jhalmuri, Brahmaputra Grilled Fish Snacks',
        meal_type: 'Evening/Snacks',
        avg_cost_bdt: 160,
        short_note: 'Lovely riverside breeze food stalls along Zainul Abedin Sangrahashala.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Ganginarpar / Station Road',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2000,
        why_stay_here: 'Walking distance to Shashi Lodge, Museum, Rail Station & Monda outlets.',
      },
      {
        area_name: 'BAU / Brahmaputra Botanical Side',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Green peaceful university edge near Botanical Garden.',
      },
    ],
  },
  Jamalpur: {
    food_spots: [
      {
        spot_name: 'Doyamoyee More & Station Bazar',
        famous_dishes: 'Jamalpur Chanar Polao, Pithali (Savory Meat-Rice Gravy), Monda Sweets',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 230,
        short_note: 'Pithali is Jamalpur\'s unique heirloom beef/mutton curry thickened with rice paste!',
      },
      {
        spot_name: 'Lauchapra Hill Park Canteens',
        famous_dishes: 'Hot Tea, Khichuri, Deshi Chicken & Bhorta',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 200,
        short_note: 'Scenic green hillock dining at Lauchapra Recreational Center.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Jamalpur Town (Doyamoyee More)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Close to rail junction, Gandhi Ashram & Nakshi Kantha craft hubs.',
      },
      {
        area_name: 'Bakshiganj / Lauchapra Eco-Gate',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1900,
        why_stay_here: 'Nearest guesthouses to Garo Hill border views at Lauchapra.',
      },
    ],
  },
  Netrokona: {
    food_spots: [
      {
        spot_name: 'Chhoto Bazar & Bara Bazar (Netrokona)',
        famous_dishes: 'Gourishankar Balish Mishti, Haor Boal & Chitol Curry, Duck Roast',
        meal_type: 'Snacks/Lunch',
        avg_cost_bdt: 220,
        short_note: 'Authentic Balish Mishti — soft creamy pillow-shaped sweet served chilled or fresh.',
      },
      {
        spot_name: 'Susang Durgapur / Birishiri Ferry Ghat',
        famous_dishes: 'Hilltop Deshi Chicken, Garo Pitha, River Fish Thali',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 240,
        short_note: 'Clean local dining near Someshwari River & China Clay Hills.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Netrokona Sadar (Station / Court Road)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1400,
        why_stay_here: 'Easy rail/bus hub linking Susang Durgapur and Kalmakanda.',
      },
      {
        area_name: 'Birishiri (Susang Durgapur Town)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1800,
        why_stay_here: 'Walking distance to YWCA/Calvary Guesthouses & Someshwari River.',
      },
    ],
  },
  Sherpur: {
    food_spots: [
      {
        spot_name: 'Sherpur New Market & Tinani Bazar',
        famous_dishes: 'Sherpur Chanar Payes (Cottage Cheese Pudding), Tulsa Mala Rice Polao',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 220,
        short_note: 'Fragrant GI-tagged Tulshimala rice & sweet Chanar Payes are Sherpur\'s top culinary pride.',
      },
      {
        spot_name: 'Gazni Abakash & Madhutila Eco-Stalls',
        famous_dishes: 'Hot Masala Tea, Hill Honey, Deshi Bhuna Khichuri',
        meal_type: 'Breakfast/Lunch',
        avg_cost_bdt: 190,
        short_note: 'Ideal afternoon picnic breaks inside the Garo Hills.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Sherpur Town (New Market / Hospital Road)',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Easy 45-min CNG access to both Gazni Abakash & Madhutila Eco Park.',
      },
      {
        area_name: 'Jhenaigati / Gazni Forest Rest Houses',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2000,
        why_stay_here: 'Right along the Garo Hill foothills for quiet sunrise forest walks.',
      },
    ],
  },

  // --- 6 Extra Iconic Hubs in PostgreSQL (bringing total to 70/70) ---
  'Tanguar Haor': {
    main_terminal_name: 'Sunamganj Bus Terminal / Tahirpur & Tekerghat Boat Ghat',
    local_transport_note:
      'Take motorbike or Laguna from Sunamganj Traffic Point to Tahirpur/Tekerghat (৳150-300), then board houseboats or engine boats on the haor.',
    extra_attractions: [
      {
        name: 'Watchtower & Swamp Coral Zone',
        description: 'Panoramic wooden watchtower amidst flooded Hijal-Koroch swamp trees.',
        est_hours: 2,
      },
      {
        name: 'Jadukata River Sandbar',
        description: 'Crystal mountain-fed river sparkling beneath the Meghalaya border hills.',
        est_hours: 2,
      },
    ],
    food_spots: [
      {
        spot_name: 'Houseboat Kitchens & Tekerghat Stalls',
        famous_dishes: 'Fresh Haor Boal/Aair Fish, Deshi Duck Curry, Bhuna Khichuri',
        meal_type: 'All Meals',
        avg_cost_bdt: 350,
        short_note: 'Overnight haor boats cook fresh local fish & duck meals right onboard.',
      },
      {
        spot_name: 'Sunamganj Traffic Point Sweet Shops',
        famous_dishes: 'Deshbandhu Sweets, Luchi-Dal, Morning Tea',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 160,
        short_note: 'Stock snacks & bottled water before departing toward Tahirpur.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Tanguar Haor Wooden Houseboats',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 3500,
        why_stay_here: 'Best immersive experience sleeping on calm open water near Watchtower & Niladri.',
      },
      {
        area_name: 'Tekerghat / Sunamganj Sadar Guesthouses',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1800,
        why_stay_here: 'Budget shore option with dawn access to Niladri Lake & Shimul Bagan.',
      },
    ],
  },
  "Saint Martin's Island": {
    main_terminal_name: 'Teknaf / Cox\'s Bazar Nuniarchara / Chattogram Ship Jetty & St. Martin\'s Jetty',
    local_transport_note:
      'Battery-run van/auto-rickshaw ৳20-50 inside island; country boats or bicycle rides to Chera Dwip.',
    extra_attractions: [
      {
        name: 'West Beach Sunset Point',
        description: 'Uninterrupted coral-lined golden horizon facing the open Bay of Bengal.',
        est_hours: 2,
      },
      {
        name: 'Dakhin Para Coral Pools',
        description: 'Natural tidal pools revealing clear reefs and marine shells at low tide.',
        est_hours: 2,
      },
      {
        name: 'Humayun Ahmed\'s Samudra Bilash Beach',
        description: 'Iconic quiet northern shoreline lined with tall swaying coconut palms.',
        est_hours: 1.5,
      },
    ],
    food_spots: [
      {
        spot_name: 'Jetty Road & West Beach Seafood BBQ',
        famous_dishes: 'BBQ Whole Coral Fish, Lobster/King Prawn, Red Snapper, Coconut Water',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 450,
        short_note: 'Select live-iced marine fish in the afternoon so beach diners charcoal-grill it for dinner.',
      },
      {
        spot_name: 'Bazar Morning Tea & Pitha Huts',
        famous_dishes: 'Fresh Coconut Chitoi Pitha, Paratha & Egg, Island Papaya',
        meal_type: 'Breakfast/Snacks',
        avg_cost_bdt: 180,
        short_note: 'Quick breakfast near Jetty Bazar before heading toward Chera Dwip.',
      },
    ],
    stay_areas: [
      {
        area_name: 'West Beach / Paschim Para Resorts',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 3800,
        why_stay_here: 'Unobstructed oceanfront cottages facing sunset waves and coral rocks.',
      },
      {
        area_name: 'Jetty Area / Bazar Road',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 2400,
        why_stay_here: 'Easy luggage walk from tourist ships and island eateries.',
      },
    ],
  },
  'Somapura Mahavihara (Paharpur)': {
    main_terminal_name: 'Jamalganj Railway Station / Joypurhat & Naogaon Bus Terminals',
    local_transport_note:
      'Auto-rickshaw or van from Jamalganj Rail Station (15 min, ~৳40/person) or Naogaon/Joypurhat (~45 min).',
    extra_attractions: [
      {
        name: 'Terracotta Plaque Gallery & Base Wall',
        description: 'Walk the outer circumference admiring 2,000+ intact 8th-century Pala terracotta carvings.',
        est_hours: 1.5,
      },
      {
        name: '177 Monastic Cells Corridor',
        description: 'Explore ancient Buddhist monks\' living quarters framing the vast central quadrangle.',
        est_hours: 1.5,
      },
      {
        name: 'Halud Vihara Satellite Mound',
        description: 'Nearby rural Pala archaeological mound amidst tranquil rice fields.',
        est_hours: 1.5,
      },
    ],
    food_spots: [
      {
        spot_name: 'Paharpur Gate Rural Hotels & Jamalganj',
        famous_dishes: 'Fresh River Fish Rice Thali, Tilakpur Pera Sandesh, Bogura Doi',
        meal_type: 'Lunch/Snacks',
        avg_cost_bdt: 200,
        short_note: 'Simple clean Bengali lunches right opposite the UNESCO archaeological gate.',
      },
      {
        spot_name: 'Naogaon / Joypurhat Town Eateries',
        famous_dishes: 'Kalai Ruti, Pera Mishti, Deshi Chicken Curry',
        meal_type: 'Dinner',
        avg_cost_bdt: 230,
        short_note: 'Greater dining variety on the evening return to Naogaon or Joypurhat.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Paharpur Parjatan Motel & Rest House',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1500,
        why_stay_here: 'Steps from the UNESCO Somapura monument for peaceful golden-hour walks.',
      },
      {
        area_name: 'Naogaon Sadar / Joypurhat Zero Point',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1800,
        why_stay_here: 'More hotel comforts, dining, and rail/bus links.',
      },
    ],
  },
  'Birishiri (Susang Durgapur)': {
    main_terminal_name: 'Susang Durgapur Bus Stand / Netrokona & Jaria Rail Stations',
    local_transport_note:
      'Hire motorbike/auto-rickshaw after crossing Someshwari River boat/bridge (~৳400-600 for China Clay Hills circuit).',
    extra_attractions: [
      {
        name: 'Kamlaranir Dighi & Maharaja Palace Site',
        description: 'Legendary historic pond and palace heritage of the Susang royal estate.',
        est_hours: 1.5,
      },
      {
        name: 'Vijaya Pur Shada Matir Pahar Viewpoint',
        description: 'Elevated white-clay ridge overlooking turquoise quarry lagoons and Garo hills.',
        est_hours: 2,
      },
    ],
    food_spots: [
      {
        spot_name: 'Durgapur Bazar & YWCA Mess',
        famous_dishes: 'Someshwari River Fish, Deshi Chicken Bhuna, Tribal Pitha & Rice',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 230,
        short_note: 'Order lunch ahead at YWCA/Kalibari guesthouses or town hotels.',
      },
      {
        spot_name: 'Netrokona Station Balish Mishti Road',
        famous_dishes: 'Signature Balish Mishti, Hot Chai, Chhana Sweets',
        meal_type: 'Snacks',
        avg_cost_bdt: 160,
        short_note: 'Grab iconic pillow-sized Balish Mishti when transiting through Netrokona.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Birishiri YWCA / Calvary Guesthouse Zone',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 1800,
        why_stay_here: 'Peaceful leafy missionary guesthouses closest to Someshwari River.',
      },
      {
        area_name: 'Susang Durgapur Town Center',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1300,
        why_stay_here: 'Walkable to night bus stand & morning auto stands.',
      },
    ],
  },
  'Kaptai Lake & Rangamati': {
    main_terminal_name: 'Rangamati Reserve Bazar Bus Terminal & Reserve Bazar Launch Ghat',
    local_transport_note:
      'Town CNG ৳25-50; Reserve an engine boat at Reserve Bazar Ghat (৳1,500-2,500/day) for Shuvolong Falls & Peda Ting Ting.',
    extra_attractions: [
      {
        name: 'Shuvolong Waterfall Boat Excursion',
        description: 'Scenic cliffside waterfall framed by towering green canyon walls across Kaptai Lake.',
        est_hours: 2.5,
      },
      {
        name: 'Rajban Vihara Buddhist Monastery',
        description: 'Peaceful hill monastery complex overlooking serene lake waters.',
        est_hours: 1.5,
      },
    ],
    food_spots: [
      {
        spot_name: 'Peda Ting Ting & Tuk Tuk Eco-Island',
        famous_dishes: 'Bamboo Chicken, Kaptai Fresh Tilapia & Chitol Curry, Hill Rice',
        meal_type: 'Lunch',
        avg_cost_bdt: 350,
        short_note: 'Stop mid-lake by boat for iconic Chakma hillside bamboo cooking.',
      },
      {
        spot_name: 'Reserve Bazar & Tabalchhari Food Stops',
        famous_dishes: 'Indigenous Fish Kebabs, Kaptai Kachki Fry, Sweet Pineapple',
        meal_type: 'Breakfast/Dinner',
        avg_cost_bdt: 240,
        short_note: 'Lively lakeside markets with hill fruits and fresh lake fish.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Reserve Bazar / Tabalchhari Waterfront',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2400,
        why_stay_here: 'Direct boat dock access, Parjatan Hanging Bridge & morning markets.',
      },
      {
        area_name: 'Polwel Park / Lakeside Eco-Resorts',
        budget_tier: 'Premium',
        avg_room_rate_bdt: 4200,
        why_stay_here: 'Quiet peninsula cottages right along shimmering Kaptai Lake.',
      },
    ],
  },
  'Historic Mosque City of Bagerhat': {
    main_terminal_name: 'Bagerhat Bus Terminal / Shat Gombuj More',
    local_transport_note:
      'Hire an Easy-Bike/rickshaw for 3–4 hours (৳300-450 total) to cover Sixty Dome Mosque, 9-Dome, Khan Jahan Tomb & Kodla Math smoothly.',
    extra_attractions: [
      {
        name: 'Bagerhat Archaeological Museum',
        description: 'Terracotta plaques, Sultanate coins & stone artifacts opposite Sixty Dome Mosque.',
        est_hours: 1,
      },
      {
        name: 'Nine Dome Mosque & Thakur Dighi',
        description: '15th-century stone-pillared brick mosque facing a tranquil historic reservoir.',
        est_hours: 1,
      },
      {
        name: 'Kodla Math Monument (Ayodhya)',
        description: 'Soaring 17th-century spire-carved terracotta temple north of Bagerhat.',
        est_hours: 1.5,
      },
    ],
    food_spots: [
      {
        spot_name: 'Shat Gombuj Gate & Bagerhat Bazar',
        famous_dishes: 'Bagda Chingri with Coconut Milk (Narkel-Chingri), Rupsha Fish, Patali Gur',
        meal_type: 'Lunch/Dinner',
        avg_cost_bdt: 260,
        short_note: 'Famous across southern Bengal for coconut-creamy giant prawns.',
      },
      {
        spot_name: 'Khan Jahan Dighi Roadside Tea & Sweets',
        famous_dishes: 'Hot Clay-cup Tea, Chhana Sandesh, Fresh Coconut Water',
        meal_type: 'Snacks',
        avg_cost_bdt: 130,
        short_note: 'Refreshing break in between mosque walks.',
      },
    ],
    stay_areas: [
      {
        area_name: 'Shat Gombuj / Bagerhat Sadar',
        budget_tier: 'Budget',
        avg_room_rate_bdt: 1700,
        why_stay_here: 'Walking/5-minute Easy-Bike ride to all UNESCO mosques; direct 45-min bus from Khulna.',
      },
      {
        area_name: 'Khulna City Center (45 min away)',
        budget_tier: 'Mid-range',
        avg_room_rate_bdt: 2500,
        why_stay_here: 'More hotel & train amenities if doing Bagerhat as a half-day heritage loop from Khulna.',
      },
    ],
  },
};

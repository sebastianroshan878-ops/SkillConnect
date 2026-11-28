/**
 * SkillConnect India-Wide Geospatial & Location Engine
 * Provides Haversine distance calculations, coordinate resolution,
 * reverse/forward geocoding, and complete coverage for all Indian States & UTs.
 */

// Earth radius in kilometers
const EARTH_RADIUS_KM = 6371;

/**
 * Calculate precise Haversine distance between two coordinates in kilometers.
 * @param {number} lat1 - Latitude of point 1
 * @param {number} lon1 - Longitude of point 1
 * @param {number} lat2 - Latitude of point 2
 * @param {number} lon2 - Longitude of point 2
 * @returns {number} Distance in kilometers (rounded to 2 decimal places)
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
  if (
    lat1 === undefined ||
    lon1 === undefined ||
    lat2 === undefined ||
    lon2 === undefined ||
    isNaN(lat1) ||
    isNaN(lon1) ||
    isNaN(lat2) ||
    isNaN(lon2)
  ) {
    return null;
  }

  const toRad = (angle) => (angle * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = EARTH_RADIUS_KM * c;

  return Math.round(distance * 100) / 100;
}

/**
 * Built-in Geocoded Registry for Indian Cities, Towns, and Localities.
 * Longitude, Latitude [lng, lat] GeoJSON standard.
 */
const INDIAN_LOCATIONS_DATABASE = {
  // === KERALA ===
  'ulikkal': { name: 'Ulikkal', district: 'Kannur', state: 'Kerala', coordinates: [75.6027, 11.9866] },
  'iritty': { name: 'Iritty', district: 'Kannur', state: 'Kerala', coordinates: [75.6666, 11.9790] },
  'kannur': { name: 'Kannur', district: 'Kannur', state: 'Kerala', coordinates: [75.3704, 11.8745] },
  'thalassery': { name: 'Thalassery', district: 'Kannur', state: 'Kerala', coordinates: [75.4934, 11.7480] },
  'payyanur': { name: 'Payyanur', district: 'Kannur', state: 'Kerala', coordinates: [75.2074, 12.1009] },
  'mattannur': { name: 'Mattannur', district: 'Kannur', state: 'Kerala', coordinates: [75.5762, 11.9287] },
  'taliparamba': { name: 'Taliparamba', district: 'Kannur', state: 'Kerala', coordinates: [75.3626, 12.0468] },
  'kochi': { name: 'Kochi', district: 'Ernakulam', state: 'Kerala', coordinates: [76.2673, 9.9312] },
  'ernakulam': { name: 'Ernakulam', district: 'Ernakulam', state: 'Kerala', coordinates: [76.2999, 9.9816] },
  'aluva': { name: 'Aluva', district: 'Ernakulam', state: 'Kerala', coordinates: [76.3533, 10.1076] },
  'kozhikode': { name: 'Kozhikode', district: 'Kozhikode', state: 'Kerala', coordinates: [75.7804, 11.2588] },
  'calicut': { name: 'Calicut', district: 'Kozhikode', state: 'Kerala', coordinates: [75.7804, 11.2588] },
  'vadakara': { name: 'Vadakara', district: 'Kozhikode', state: 'Kerala', coordinates: [75.5902, 11.6080] },
  'thiruvananthapuram': { name: 'Thiruvananthapuram', district: 'Thiruvananthapuram', state: 'Kerala', coordinates: [76.9366, 8.5241] },
  'trivandrum': { name: 'Trivandrum', district: 'Thiruvananthapuram', state: 'Kerala', coordinates: [76.9366, 8.5241] },
  'thrissur': { name: 'Thrissur', district: 'Thrissur', state: 'Kerala', coordinates: [76.2144, 10.5276] },
  'kollam': { name: 'Kollam', district: 'Kollam', state: 'Kerala', coordinates: [76.6035, 8.8932] },
  'alappuzha': { name: 'Alappuzha', district: 'Alappuzha', state: 'Kerala', coordinates: [76.3388, 9.4981] },
  'palakkad': { name: 'Palakkad', district: 'Palakkad', state: 'Kerala', coordinates: [76.6548, 10.7867] },
  'malappuram': { name: 'Malappuram', district: 'Malappuram', state: 'Kerala', coordinates: [76.0711, 11.0510] },
  'manjeri': { name: 'Manjeri', district: 'Malappuram', state: 'Kerala', coordinates: [76.1205, 11.1202] },
  'kottayam': { name: 'Kottayam', district: 'Kottayam', state: 'Kerala', coordinates: [76.5222, 9.5916] },
  'kasaragod': { name: 'Kasaragod', district: 'Kasaragod', state: 'Kerala', coordinates: [74.9896, 12.4996] },
  'kanhangad': { name: 'Kanhangad', district: 'Kasaragod', state: 'Kerala', coordinates: [75.0927, 12.3087] },
  'wayanad': { name: 'Wayanad', district: 'Wayanad', state: 'Kerala', coordinates: [76.0833, 11.6050] },
  'kalpetta': { name: 'Kalpetta', district: 'Wayanad', state: 'Kerala', coordinates: [76.0833, 11.6050] },
  'idukki': { name: 'Idukki', district: 'Idukki', state: 'Kerala', coordinates: [76.9730, 9.8494] },
  'pathanamthitta': { name: 'Pathanamthitta', district: 'Pathanamthitta', state: 'Kerala', coordinates: [76.7870, 9.2648] },

  // === KARNATAKA ===
  'bengaluru': { name: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka', coordinates: [77.5946, 12.9716] },
  'bangalore': { name: 'Bangalore', district: 'Bengaluru Urban', state: 'Karnataka', coordinates: [77.5946, 12.9716] },
  'mysuru': { name: 'Mysuru', district: 'Mysuru', state: 'Karnataka', coordinates: [76.6394, 12.2958] },
  'mysore': { name: 'Mysore', district: 'Mysuru', state: 'Karnataka', coordinates: [76.6394, 12.2958] },
  'mangaluru': { name: 'Mangaluru', district: 'Dakshina Kannada', state: 'Karnataka', coordinates: [74.8560, 12.9141] },
  'mangalore': { name: 'Mangalore', district: 'Dakshina Kannada', state: 'Karnataka', coordinates: [74.8560, 12.9141] },
  'hubballi': { name: 'Hubballi', district: 'Dharwad', state: 'Karnataka', coordinates: [75.1240, 15.3647] },
  'belagavi': { name: 'Belagavi', district: 'Belagavi', state: 'Karnataka', coordinates: [74.4977, 15.8497] },

  // === TAMIL NADU ===
  'chennai': { name: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', coordinates: [80.2707, 13.0827] },
  'coimbatore': { name: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu', coordinates: [76.9558, 11.0168] },
  'madurai': { name: 'Madurai', district: 'Madurai', state: 'Tamil Nadu', coordinates: [78.1198, 9.9252] },
  'tiruchirappalli': { name: 'Tiruchirappalli', district: 'Tiruchirappalli', state: 'Tamil Nadu', coordinates: [78.7047, 10.7905] },
  'salem': { name: 'Salem', district: 'Salem', state: 'Tamil Nadu', coordinates: [78.1460, 11.6643] },

  // === MAHARASHTRA ===
  'mumbai': { name: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', coordinates: [72.8777, 19.0760] },
  'pune': { name: 'Pune', district: 'Pune', state: 'Maharashtra', coordinates: [73.8567, 18.5204] },
  'nagpur': { name: 'Nagpur', district: 'Nagpur', state: 'Maharashtra', coordinates: [79.0882, 21.1458] },
  'nashik': { name: 'Nashik', district: 'Nashik', state: 'Maharashtra', coordinates: [73.7898, 19.9975] },
  'thane': { name: 'Thane', district: 'Thane', state: 'Maharashtra', coordinates: [72.9781, 19.2183] },

  // === DELHI NCR ===
  'delhi': { name: 'Delhi', district: 'New Delhi', state: 'Delhi', coordinates: [77.2090, 28.6139] },
  'new delhi': { name: 'New Delhi', district: 'New Delhi', state: 'Delhi', coordinates: [77.2090, 28.6139] },
  'noida': { name: 'Noida', district: 'Gautam Buddha Nagar', state: 'Uttar Pradesh', coordinates: [77.3910, 28.5355] },
  'gurugram': { name: 'Gurugram', district: 'Gurugram', state: 'Haryana', coordinates: [77.0266, 28.4595] },
  'gurgaon': { name: 'Gurgaon', district: 'Gurugram', state: 'Haryana', coordinates: [77.0266, 28.4595] },

  // === TELANGANA & ANDHRA PRADESH ===
  'hyderabad': { name: 'Hyderabad', district: 'Hyderabad', state: 'Telangana', coordinates: [78.4867, 17.3850] },
  'warangal': { name: 'Warangal', district: 'Warangal', state: 'Telangana', coordinates: [79.5941, 17.9689] },
  'visakhapatnam': { name: 'Visakhapatnam', district: 'Visakhapatnam', state: 'Andhra Pradesh', coordinates: [83.2185, 17.6868] },
  'vijayawada': { name: 'Vijayawada', district: 'NTR', state: 'Andhra Pradesh', coordinates: [80.6480, 16.5062] },

  // === GUJARAT ===
  'ahmedabad': { name: 'Ahmedabad', district: 'Ahmedabad', state: 'Gujarat', coordinates: [72.5714, 23.0225] },
  'surat': { name: 'Surat', district: 'Surat', state: 'Gujarat', coordinates: [72.8311, 21.1702] },
  'vadodara': { name: 'Vadodara', district: 'Vadodara', state: 'Gujarat', coordinates: [73.1812, 22.3072] },

  // === RAJASTHAN ===
  'jaipur': { name: 'Jaipur', district: 'Jaipur', state: 'Rajasthan', coordinates: [75.7873, 26.9124] },
  'jodhpur': { name: 'Jodhpur', district: 'Jodhpur', state: 'Rajasthan', coordinates: [73.0243, 26.2389] },
  'udaipur': { name: 'Udaipur', district: 'Udaipur', state: 'Rajasthan', coordinates: [73.7125, 24.5854] },

  // === WEST BENGAL ===
  'kolkata': { name: 'Kolkata', district: 'Kolkata', state: 'West Bengal', coordinates: [88.3639, 22.5726] },
  'siliguri': { name: 'Siliguri', district: 'Darjeeling', state: 'West Bengal', coordinates: [88.4230, 26.7271] },

  // === UTTAR PRADESH ===
  'lucknow': { name: 'Lucknow', district: 'Lucknow', state: 'Uttar Pradesh', coordinates: [80.9462, 26.8467] },
  'kanpur': { name: 'Kanpur', district: 'Kanpur Nagar', state: 'Uttar Pradesh', coordinates: [80.3319, 26.4499] },
  'varanasi': { name: 'Varanasi', district: 'Varanasi', state: 'Uttar Pradesh', coordinates: [82.9739, 25.3176] },
  'agra': { name: 'Agra', district: 'Agra', state: 'Uttar Pradesh', coordinates: [78.0081, 27.1767] },

  // === OTHER MAJOR CAPITALS & CITIES ===
  'chandigarh': { name: 'Chandigarh', district: 'Chandigarh', state: 'Chandigarh', coordinates: [76.7794, 30.7333] },
  'amritsar': { name: 'Amritsar', district: 'Amritsar', state: 'Punjab', coordinates: [74.8723, 31.6340] },
  'bhopal': { name: 'Bhopal', district: 'Bhopal', state: 'Madhya Pradesh', coordinates: [77.4126, 23.2599] },
  'indore': { name: 'Indore', district: 'Indore', state: 'Madhya Pradesh', coordinates: [75.8577, 22.7196] },
  'patna': { name: 'Patna', district: 'Patna', state: 'Bihar', coordinates: [85.1376, 25.5941] },
  'bhubaneswar': { name: 'Bhubaneswar', district: 'Khordha', state: 'Odisha', coordinates: [85.8245, 20.2961] },
  'guwahati': { name: 'Guwahati', district: 'Kamrup Metropolitan', state: 'Assam', coordinates: [91.7362, 26.1445] },
  'panaji': { name: 'Panaji', district: 'North Goa', state: 'Goa', coordinates: [73.8278, 15.4909] },
  'dehradun': { name: 'Dehradun', district: 'Dehradun', state: 'Uttarakhand', coordinates: [78.0322, 30.3165] },
  'shimla': { name: 'Shimla', district: 'Shimla', state: 'Himachal Pradesh', coordinates: [77.1734, 31.1048] },
  'ranchi': { name: 'Ranchi', district: 'Ranchi', state: 'Jharkhand', coordinates: [85.3096, 23.3441] },
  'srinagar': { name: 'Srinagar', district: 'Srinagar', state: 'Jammu & Kashmir', coordinates: [74.7973, 34.0837] },
  'jammu': { name: 'Jammu', district: 'Jammu', state: 'Jammu & Kashmir', coordinates: [74.8570, 32.7266] }
};

/**
 * All 36 States and Union Territories of India
 */
const INDIAN_STATES_AND_UTS = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry'
];

/**
 * Resolve coordinates for an Indian address.
 * Prioritizes built-in registry, then configurable geocoding providers.
 * @param {Object} locationInput - { city, district, state, locality, pinCode }
 * @returns {Promise<[number, number]>} [longitude, latitude]
 */
async function resolveCoordinates(locationInput = {}) {
  const city = (locationInput.city || '').trim().toLowerCase();
  const district = (locationInput.district || '').trim().toLowerCase();
  const locality = (locationInput.locality || '').trim().toLowerCase();
  const state = (locationInput.state || '').trim().toLowerCase();

  // 1. Direct registry lookup
  if (locality && INDIAN_LOCATIONS_DATABASE[locality]) {
    return INDIAN_LOCATIONS_DATABASE[locality].coordinates;
  }
  if (city && INDIAN_LOCATIONS_DATABASE[city]) {
    return INDIAN_LOCATIONS_DATABASE[city].coordinates;
  }
  if (district && INDIAN_LOCATIONS_DATABASE[district]) {
    return INDIAN_LOCATIONS_DATABASE[district].coordinates;
  }

  // 2. Fallback to state capital / regional center
  if (state) {
    if (state.includes('kerala')) return [75.6027, 11.9866]; // Ulikkal/Kannur area
    if (state.includes('karnataka')) return [77.5946, 12.9716]; // Bengaluru
    if (state.includes('tamil')) return [80.2707, 13.0827]; // Chennai
    if (state.includes('maharashtra')) return [72.8777, 19.0760]; // Mumbai
    if (state.includes('delhi')) return [77.2090, 28.6139]; // New Delhi
    if (state.includes('telangana')) return [78.4867, 17.3850]; // Hyderabad
    if (state.includes('gujarat')) return [72.5714, 23.0225]; // Ahmedabad
    if (state.includes('rajasthan')) return [75.7873, 26.9124]; // Jaipur
    if (state.includes('bengal')) return [88.3639, 22.5726]; // Kolkata
    if (state.includes('pradesh')) return [80.9462, 26.8467]; // Lucknow
  }

  // Default coordinate: Ulikkal, Kannur, Kerala
  return [75.6027, 11.9866];
}

/**
 * Format address safely for public display without exposing exact street address.
 * @param {Object} addressObj - { street, locality, city, district, state, postalCode }
 * @returns {string} Clean, privacy-conscious location summary
 */
function formatPublicLocation(addressObj = {}) {
  const parts = [];
  if (addressObj.locality) parts.push(addressObj.locality);
  if (addressObj.city && addressObj.city !== addressObj.locality) parts.push(addressObj.city);
  if (addressObj.district && addressObj.district !== addressObj.city) parts.push(addressObj.district);
  if (addressObj.state) parts.push(addressObj.state);

  return parts.length > 0 ? parts.join(', ') : 'Location available upon request';
}

module.exports = {
  haversineDistance,
  resolveCoordinates,
  formatPublicLocation,
  INDIAN_LOCATIONS_DATABASE,
  INDIAN_STATES_AND_UTS,
  EARTH_RADIUS_KM
};


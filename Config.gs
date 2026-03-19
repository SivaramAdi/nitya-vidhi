// ============================================================
// Config.gs — Central configuration for Nitya Vidhi
// All environment-specific values live here.
// ============================================================

var CONFIG = {

  // ----------------------------------------------------------
  // Prokerala API (https://api.prokerala.com/v2/)
  // Register at https://api.prokerala.com/signup to get creds.
  // ----------------------------------------------------------
  PROKERALA: {
    CLIENT_ID:     'YOUR_PROKERALA_CLIENT_ID',     // TODO: replace
    CLIENT_SECRET: 'YOUR_PROKERALA_CLIENT_SECRET', // TODO: replace
    BASE_URL:      'https://api.prokerala.com/v2/astrology',
    TOKEN_URL:     'https://api.prokerala.com/token',
    AYANAMSA:      1,   // 1 = Lahiri (standard for Telugu/South Indian panchang)
  },

  // ----------------------------------------------------------
  // Google Sheets DB
  // Create a blank Spreadsheet and paste its ID below.
  // ----------------------------------------------------------
  SPREADSHEET_ID: 'YOUR_GOOGLE_SPREADSHEET_ID',   // TODO: replace

  // ----------------------------------------------------------
  // Location clustering
  // Coordinates are rounded to this step (degrees) so nearby
  // users share the same cached panchang. 0.5° ≈ 55 km.
  // ----------------------------------------------------------
  LOCATION_GRID: 0.5,

  // ----------------------------------------------------------
  // Cache TTL (GAS CacheService, max 21600 = 6 hours)
  // ----------------------------------------------------------
  CACHE_TTL_SECONDS: 21600,

  // ----------------------------------------------------------
  // Default location (used for guest users who deny geolocation)
  // Defaults to Hyderabad.
  // ----------------------------------------------------------
  DEFAULT_LAT: 17.5,
  DEFAULT_LON: 78.5,

  // ----------------------------------------------------------
  // App metadata
  // ----------------------------------------------------------
  APP_NAME:    'Nitya Vidhi',
  APP_VERSION: '0.1.0',
};

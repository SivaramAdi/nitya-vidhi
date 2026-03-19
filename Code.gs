// ============================================================
// Code.gs — Main entry point for the Nitya Vidhi web app.
// Handles doGet() routing and top-level API dispatch.
// ============================================================

/**
 * Web app entry point. Serves the SPA shell.
 */
function doGet(e) {
  return HtmlService
    .createTemplateFromFile('index')
    .evaluate()
    .setTitle(CONFIG.APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Include helper — used in index.html to inline styles/scripts.
 * Usage: <?!= include('styles') ?>
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// ----------------------------------------------------------
// Server-side API functions called via google.script.run
// ----------------------------------------------------------

/**
 * Returns today's panchang for the given coordinates.
 * @param {number} lat
 * @param {number} lon
 * @returns {Object} panchang data
 */
function getTodayPanchang(lat, lon) {
  return PanchangService.getForToday(lat, lon);
}

/**
 * Returns slokams and rituals for the given panchang context.
 * @param {Object} panchangContext  — { thithi, vara, nakshatra, ... }
 * @param {Object} userContext      — { dasa, antardasa, ... } or null for guest
 * @returns {Object} { slokams: [], rituals: [] }
 */
function getDailyContent(panchangContext, userContext) {
  return ContentService.getDaily(panchangContext, userContext);
}

/**
 * Saves user profile (called after Google Sign-In + form submit).
 * @param {Object} profile — { dob, birthPlace, birthLat, birthLon }
 * @returns {Object} { success: boolean, userId: string }
 */
function saveUserProfile(profile) {
  return UserService.saveProfile(profile);
}

/**
 * Returns the current user's horoscope summary (dasa, gochara highlights).
 * @returns {Object} horoscope data or null if not registered
 */
function getUserHoroscope() {
  return UserService.getHoroscope();
}

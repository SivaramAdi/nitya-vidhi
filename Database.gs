// ============================================================
// Database.gs — Google Sheets abstraction layer.
// All sheet names and column schemas are defined here.
// ============================================================

var DB = (function () {

  // ----------------------------------------------------------
  // Sheet name constants
  // ----------------------------------------------------------
  var SHEETS = {
    USERS:          'Users',
    HOROSCOPES:     'Horoscopes',
    SLOKAMS:        'Slokams',
    RITUALS:        'Rituals',
    PANCHANG_CACHE: 'PanchangCache',
    PLANET_CACHE:   'PlanetCache',
    DASA_EVENTS:    'DasaEvents',
    API_TOKENS:     'ApiTokens',
  };

  // ----------------------------------------------------------
  // Column schemas (1-indexed, matching sheet column order)
  // ----------------------------------------------------------
  var SCHEMA = {

    USERS: {
      USER_ID:      1,  // Google sub (unique ID)
      EMAIL:        2,
      NAME:         3,
      DOB:          4,  // ISO date string YYYY-MM-DD
      BIRTH_PLACE:  5,  // Free text
      BIRTH_LAT:    6,
      BIRTH_LON:    7,
      TIMEZONE:     8,
      CREATED_AT:   9,
      UPDATED_AT:   10,
    },

    HOROSCOPES: {
      USER_ID:      1,
      LAGNA:        2,  // Rising sign (1-12)
      RASHI:        3,  // Moon sign (1-12)
      NAKSHATRA:    4,  // Birth nakshatra index (0-26)
      DASA_START:   5,  // ISO date of current dasa start
      CHART_JSON:   6,  // Full natal chart as JSON string
      UPDATED_AT:   7,
    },

    PANCHANG_CACHE: {
      DATE:         1,  // YYYY-MM-DD
      LOCATION_KEY: 2,  // "lat_lon" rounded to grid
      THITHI:       3,  // 1-30
      THITHI_NAME:  4,  // e.g. "Ekadasi"
      VARA:         5,  // 0-6 (0=Sunday)
      VARA_NAME:    6,  // e.g. "Guruvar"
      NAKSHATRA:    7,  // 0-26
      NAKSHATRA_NAME: 8,
      YOGA:         9,
      YOGA_NAME:    10,
      KARANA:       11,
      KARANA_NAME:  12,
      SUNRISE:      13, // ISO datetime
      SUNSET:       14,
      MOONRISE:     15,
      MOONSET:      16,
      RAW_JSON:     17, // Full Prokerala response
      FETCHED_AT:   18,
    },

    PLANET_CACHE: {
      DATE:         1,  // YYYY-MM-DD
      SUN:          2,  // sidereal longitude degrees
      MOON:         3,
      MARS:         4,
      MERCURY:      5,
      JUPITER:      6,
      VENUS:        7,
      SATURN:       8,
      RAHU:         9,
      KETU:         10,
      RAW_JSON:     11,
      FETCHED_AT:   12,
    },

    SLOKAMS: {
      ID:               1,
      TRIGGER_THITHI:   2,  // thithi name or "*"
      TRIGGER_VARA:     3,  // vara name or "*"
      TRIGGER_NAKSHATRA:4,  // nakshatra name or "*"
      TRIGGER_DASA:     5,  // planet name or "*"
      TRIGGER_TRANSIT:  6,  // "Jupiter_in_Aries" style or "*"
      DEVANAGARI:       7,
      TELUGU:           8,
      TRANSLITERATION:  9,
      MEANING_EN:       10,
      SOURCE:           11, // e.g. "Vishnu Sahasranama v12"
      AUDIO_URL:        12, // placeholder, empty for now
      ACTIVE:           13, // TRUE/FALSE
    },

    RITUALS: {
      ID:               1,
      LEVEL:            2,  // "basic" | "intermediate" | "advanced"
      TRIGGER_THITHI:   2,
      TRIGGER_VARA:     3,
      TRIGGER_NAKSHATRA:4,
      TRIGGER_DASA:     5,
      TITLE_DEVANAGARI: 6,
      TITLE_TELUGU:     7,
      TITLE_EN:         8,
      STEPS_JSON:       9,  // JSON array of step objects
      DURATION_MINS:    10,
      ACTIVE:           11,
    },

    API_TOKENS: {
      SERVICE:      1,  // e.g. "prokerala"
      ACCESS_TOKEN: 2,
      EXPIRES_AT:   3,  // ISO datetime
    },

  };

  // ----------------------------------------------------------
  // Private helpers
  // ----------------------------------------------------------
  function getSheet(name) {
    var ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    var sheet = ss.getSheetByName(name);
    if (!sheet) throw new Error('Sheet not found: ' + name);
    return sheet;
  }

  function getAllRows(sheetName) {
    var sheet = getSheet(sheetName);
    var data = sheet.getDataRange().getValues();
    return data.length > 1 ? data.slice(1) : []; // skip header row
  }

  function appendRow(sheetName, rowArray) {
    getSheet(sheetName).appendRow(rowArray);
  }

  function findRowIndex(sheetName, colIndex, value) {
    var rows = getAllRows(sheetName);
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][colIndex - 1] === value) return i + 2; // +2: header + 0-index
    }
    return -1;
  }

  function updateRow(sheetName, rowIndex, rowArray) {
    var sheet = getSheet(sheetName);
    sheet.getRange(rowIndex, 1, 1, rowArray.length).setValues([rowArray]);
  }

  // ----------------------------------------------------------
  // Public API
  // ----------------------------------------------------------
  return {
    SHEETS: SHEETS,
    SCHEMA: SCHEMA,
    getSheet: getSheet,
    getAllRows: getAllRows,
    appendRow: appendRow,
    findRowIndex: findRowIndex,
    updateRow: updateRow,

    /**
     * Initialise all required sheets with header rows.
     * Run once manually from the Apps Script editor.
     */
    bootstrap: function () {
      var ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);

      var headers = {
        Users:         ['user_id','email','name','dob','birth_place','birth_lat','birth_lon','timezone','created_at','updated_at'],
        Horoscopes:    ['user_id','lagna','rashi','nakshatra','dasa_start','chart_json','updated_at'],
        PanchangCache: ['date','location_key','thithi','thithi_name','vara','vara_name','nakshatra','nakshatra_name','yoga','yoga_name','karana','karana_name','sunrise','sunset','moonrise','moonset','raw_json','fetched_at'],
        PlanetCache:   ['date','sun','moon','mars','mercury','jupiter','venus','saturn','rahu','ketu','raw_json','fetched_at'],
        Slokams:       ['id','trigger_thithi','trigger_vara','trigger_nakshatra','trigger_dasa','trigger_transit','devanagari','telugu','transliteration','meaning_en','source','audio_url','active'],
        Rituals:       ['id','level','trigger_thithi','trigger_vara','trigger_nakshatra','trigger_dasa','title_devanagari','title_telugu','title_en','steps_json','duration_mins','active'],
        DasaEvents:    ['user_id','planet','start_date','end_date','antardasa_json'],
        ApiTokens:     ['service','access_token','expires_at'],
      };

      Object.keys(headers).forEach(function (name) {
        var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
        if (sheet.getLastRow() === 0) {
          sheet.appendRow(headers[name]);
        }
      });

      Logger.log('Database bootstrap complete.');
    },
  };

})();

// ============================================================
// PanchangService.gs — Daily panchang with two-layer cache.
//
// Layer 1: GAS CacheService (in-memory, 6hr TTL)
// Layer 2: Google Sheets PanchangCache (permanent, monthly batch)
//
// Location clustering: coordinates rounded to CONFIG.LOCATION_GRID
// so nearby users share the same cached panchang data.
// ============================================================

var PanchangService = (function () {

  // ----------------------------------------------------------
  // Location helpers
  // ----------------------------------------------------------

  function clusterKey(lat, lon) {
    var g = CONFIG.LOCATION_GRID;
    var rLat = Math.round(lat / g) * g;
    var rLon = Math.round(lon / g) * g;
    return rLat.toFixed(1) + '_' + rLon.toFixed(1);
  }

  function clusterCoords(lat, lon) {
    var g = CONFIG.LOCATION_GRID;
    return {
      lat: Math.round(lat / g) * g,
      lon: Math.round(lon / g) * g,
    };
  }

  // ----------------------------------------------------------
  // Date helpers
  // ----------------------------------------------------------

  function todayISO() {
    var now = new Date();
    return Utilities.formatDate(now, 'Asia/Kolkata', 'yyyy-MM-dd');
  }

  function sunriseISOForDate(dateStr, lat, lon) {
    // Use 6:00 AM local time as the panchang reference point (sunrise proxy)
    // Prokerala will return actual sunrise in its response.
    return dateStr + 'T06:00:00+05:30';
  }

  function monthDates(yearMonth) {
    // yearMonth = "YYYY-MM"
    var parts = yearMonth.split('-');
    var year  = parseInt(parts[0]);
    var month = parseInt(parts[1]);
    var dates = [];
    var d = new Date(year, month - 1, 1);
    while (d.getMonth() === month - 1) {
      dates.push(Utilities.formatDate(d, 'Asia/Kolkata', 'yyyy-MM-dd'));
      d.setDate(d.getDate() + 1);
    }
    return dates;
  }

  // ----------------------------------------------------------
  // Layer 1: GAS CacheService
  // ----------------------------------------------------------

  function cacheKey(dateStr, locKey) {
    return 'panchang_' + dateStr + '_' + locKey;
  }

  function readMemoryCache(dateStr, locKey) {
    var cache = CacheService.getScriptCache();
    var val = cache.get(cacheKey(dateStr, locKey));
    return val ? JSON.parse(val) : null;
  }

  function writeMemoryCache(dateStr, locKey, data) {
    var cache = CacheService.getScriptCache();
    try {
      cache.put(cacheKey(dateStr, locKey), JSON.stringify(data), CONFIG.CACHE_TTL_SECONDS);
    } catch (e) {
      // Cache write failure is non-fatal (value too large, etc.)
      Logger.log('CacheService write warning: ' + e.message);
    }
  }

  // ----------------------------------------------------------
  // Layer 2: Sheets PanchangCache
  // ----------------------------------------------------------

  function readSheetCache(dateStr, locKey) {
    var rows = DB.getAllRows(DB.SHEETS.PANCHANG_CACHE);
    var S = DB.SCHEMA.PANCHANG_CACHE;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r[S.DATE - 1] === dateStr && r[S.LOCATION_KEY - 1] === locKey) {
        return parseSheetRow(r);
      }
    }
    return null;
  }

  function writeSheetCache(data) {
    var S = DB.SCHEMA.PANCHANG_CACHE;
    var row = new Array(S.FETCHED_AT);
    row[S.DATE - 1]          = data.date;
    row[S.LOCATION_KEY - 1]  = data.locationKey;
    row[S.THITHI - 1]        = data.thithi;
    row[S.THITHI_NAME - 1]   = data.thithiName;
    row[S.VARA - 1]          = data.vara;
    row[S.VARA_NAME - 1]     = data.varaName;
    row[S.NAKSHATRA - 1]     = data.nakshatra;
    row[S.NAKSHATRA_NAME - 1]= data.nakshatraName;
    row[S.YOGA - 1]          = data.yoga;
    row[S.YOGA_NAME - 1]     = data.yogaName;
    row[S.KARANA - 1]        = data.karana;
    row[S.KARANA_NAME - 1]   = data.karanaName;
    row[S.SUNRISE - 1]       = data.sunrise;
    row[S.SUNSET - 1]        = data.sunset;
    row[S.MOONRISE - 1]      = data.moonrise;
    row[S.MOONSET - 1]       = data.moonset;
    row[S.RAW_JSON - 1]      = JSON.stringify(data.raw);
    row[S.FETCHED_AT - 1]    = new Date().toISOString();
    DB.appendRow(DB.SHEETS.PANCHANG_CACHE, row);
  }

  function parseSheetRow(r) {
    var S = DB.SCHEMA.PANCHANG_CACHE;
    return {
      date:          r[S.DATE - 1],
      locationKey:   r[S.LOCATION_KEY - 1],
      thithi:        r[S.THITHI - 1],
      thithiName:    r[S.THITHI_NAME - 1],
      vara:          r[S.VARA - 1],
      varaName:      r[S.VARA_NAME - 1],
      nakshatra:     r[S.NAKSHATRA - 1],
      nakshatraName: r[S.NAKSHATRA_NAME - 1],
      yoga:          r[S.YOGA - 1],
      yogaName:      r[S.YOGA_NAME - 1],
      karana:        r[S.KARANA - 1],
      karanaName:    r[S.KARANA_NAME - 1],
      sunrise:       r[S.SUNRISE - 1],
      sunset:        r[S.SUNSET - 1],
      moonrise:      r[S.MOONRISE - 1],
      moonset:       r[S.MOONSET - 1],
    };
  }

  // ----------------------------------------------------------
  // Prokerala response → normalised panchang object
  // ----------------------------------------------------------

  function normaliseProkerala(raw, dateStr, locKey) {
    // TODO: map actual Prokerala JSON structure once API key is configured.
    // Prokerala /panchang response shape (v2):
    //   data.tithi.details[0].name, data.nakshatra.details[0].name, etc.
    var d = raw.data || {};

    return {
      date:          dateStr,
      locationKey:   locKey,
      thithi:        d.tithi   ? d.tithi.details[0].number  : null,
      thithiName:    d.tithi   ? d.tithi.details[0].name    : 'Unknown',
      vara:          d.vaara   ? d.vaara.id                  : null,
      varaName:      d.vaara   ? d.vaara.name                : 'Unknown',
      nakshatra:     d.nakshatra ? d.nakshatra.details[0].number : null,
      nakshatraName: d.nakshatra ? d.nakshatra.details[0].name   : 'Unknown',
      yoga:          d.yoga   ? d.yoga.details[0].number : null,
      yogaName:      d.yoga   ? d.yoga.details[0].name   : 'Unknown',
      karana:        d.karana ? d.karana.details[0].number : null,
      karanaName:    d.karana ? d.karana.details[0].name   : 'Unknown',
      sunrise:       d.sunrise  || null,
      sunset:        d.sunset   || null,
      moonrise:      d.moonrise || null,
      moonset:       d.moonset  || null,
      raw:           raw,
    };
  }

  // ----------------------------------------------------------
  // Monthly batch pre-fetch
  // ----------------------------------------------------------

  /**
   * Pre-fetches and caches all days of the current month
   * for a given location cluster. Called lazily on first miss.
   */
  function prefetchMonth(yearMonth, lat, lon, locKey) {
    var dates = monthDates(yearMonth);
    var coords = clusterCoords(lat, lon);

    dates.forEach(function (dateStr) {
      // Skip if already cached
      if (readSheetCache(dateStr, locKey)) return;

      try {
        var iso = sunriseISOForDate(dateStr, coords.lat, coords.lon);
        var raw = ProkeralaApi.getPanchang(iso, coords.lat, coords.lon);
        var data = normaliseProkerala(raw, dateStr, locKey);
        writeSheetCache(data);
        Utilities.sleep(300); // polite delay between API calls
      } catch (e) {
        Logger.log('prefetchMonth error for ' + dateStr + ': ' + e.message);
      }
    });
  }

  // ----------------------------------------------------------
  // Public interface
  // ----------------------------------------------------------

  /**
   * Returns today's panchang for the given coordinates.
   * Hit order: CacheService → Sheets → Prokerala API (triggers month prefetch)
   */
  function getForToday(lat, lon) {
    lat = lat || CONFIG.DEFAULT_LAT;
    lon = lon || CONFIG.DEFAULT_LON;

    var dateStr = todayISO();
    var locKey  = clusterKey(lat, lon);

    // Layer 1: in-memory cache
    var cached = readMemoryCache(dateStr, locKey);
    if (cached) return cached;

    // Layer 2: sheets cache
    cached = readSheetCache(dateStr, locKey);
    if (cached) {
      writeMemoryCache(dateStr, locKey, cached);
      return cached;
    }

    // Cache miss — fetch entire month from Prokerala
    var yearMonth = dateStr.substring(0, 7);
    prefetchMonth(yearMonth, lat, lon, locKey);

    // Re-read from sheets
    cached = readSheetCache(dateStr, locKey);
    if (cached) {
      writeMemoryCache(dateStr, locKey, cached);
      return cached;
    }

    throw new Error('Could not fetch panchang for ' + dateStr + ' / ' + locKey);
  }

  /**
   * Returns panchang for a specific date (used for horoscope matching).
   */
  function getForDate(dateStr, lat, lon) {
    lat = lat || CONFIG.DEFAULT_LAT;
    lon = lon || CONFIG.DEFAULT_LON;

    var locKey = clusterKey(lat, lon);

    var cached = readMemoryCache(dateStr, locKey) || readSheetCache(dateStr, locKey);
    if (cached) return cached;

    var yearMonth = dateStr.substring(0, 7);
    prefetchMonth(yearMonth, lat, lon, locKey);

    return readSheetCache(dateStr, locKey);
  }

  return {
    getForToday: getForToday,
    getForDate:  getForDate,
    clusterKey:  clusterKey,
  };

})();

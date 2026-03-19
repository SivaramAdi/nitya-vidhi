// ============================================================
// UserService.gs — User profile, horoscope and session management.
// ============================================================

var UserService = (function () {

  function currentUserId() {
    return Session.getActiveUser().getEmail(); // used as unique key
  }

  // ----------------------------------------------------------
  // Profile
  // ----------------------------------------------------------

  function saveProfile(profile) {
    var userId = currentUserId();
    if (!userId) return { success: false, error: 'Not signed in' };

    var S = DB.SCHEMA.USERS;
    var existing = DB.findRowIndex(DB.SHEETS.USERS, S.USER_ID, userId);
    var now = new Date().toISOString();

    var row = [
      userId,
      profile.email || userId,
      profile.name  || '',
      profile.dob,          // YYYY-MM-DD
      profile.birthPlace,
      profile.birthLat,
      profile.birthLon,
      profile.timezone || 'Asia/Kolkata',
      existing > 0 ? '' : now, // created_at only on insert
      now,
    ];

    if (existing > 0) {
      row[S.CREATED_AT - 1] = DB.getAllRows(DB.SHEETS.USERS)[existing - 2][S.CREATED_AT - 1];
      DB.updateRow(DB.SHEETS.USERS, existing, row);
    } else {
      DB.appendRow(DB.SHEETS.USERS, row);
    }

    // Trigger async horoscope computation
    computeAndCacheHoroscope(userId, profile);

    return { success: true, userId: userId };
  }

  function getProfile(userId) {
    userId = userId || currentUserId();
    var S = DB.SCHEMA.USERS;
    var rows = DB.getAllRows(DB.SHEETS.USERS);
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][S.USER_ID - 1] === userId) {
        var r = rows[i];
        return {
          userId:    r[S.USER_ID - 1],
          email:     r[S.EMAIL - 1],
          name:      r[S.NAME - 1],
          dob:       r[S.DOB - 1],
          birthPlace:r[S.BIRTH_PLACE - 1],
          birthLat:  r[S.BIRTH_LAT - 1],
          birthLon:  r[S.BIRTH_LON - 1],
          timezone:  r[S.TIMEZONE - 1],
        };
      }
    }
    return null;
  }

  // ----------------------------------------------------------
  // Horoscope
  // ----------------------------------------------------------

  function computeAndCacheHoroscope(userId, profile) {
    try {
      // Build birth datetime ISO string from DOB
      // TODO: collect birth time from user (for now default to sunrise ~6AM)
      var birthIso = profile.dob + 'T06:00:00+05:30';

      var raw = ProkeralaApi.getKundli(birthIso, profile.birthLat, profile.birthLon);
      var chart = normaliseKundli(raw);

      var S = DB.SCHEMA.HOROSCOPES;
      var existing = DB.findRowIndex(DB.SHEETS.HOROSCOPES, S.USER_ID, userId);
      var row = [
        userId,
        chart.lagna,
        chart.rashi,
        chart.nakshatra,
        chart.dasaStart,
        JSON.stringify(chart),
        new Date().toISOString(),
      ];

      if (existing > 0) {
        DB.updateRow(DB.SHEETS.HOROSCOPES, existing, row);
      } else {
        DB.appendRow(DB.SHEETS.HOROSCOPES, row);
      }
    } catch (e) {
      Logger.log('Horoscope compute error for ' + userId + ': ' + e.message);
    }
  }

  function normaliseKundli(raw) {
    // TODO: map Prokerala /kundli response once API key is configured.
    // Placeholder structure — fields will be verified against live API.
    var d = raw.data || {};
    return {
      lagna:     d.ascendant ? d.ascendant.id   : null,
      rashi:     d.moon_sign ? d.moon_sign.id   : null,
      nakshatra: d.nakshatra ? d.nakshatra.id   : null,
      dasaStart: d.dasa      ? d.dasa.start_date : null,
      planets:   d.planets   || [],
    };
  }

  function getHoroscope() {
    var userId = currentUserId();
    if (!userId) return null;

    var S = DB.SCHEMA.HOROSCOPES;
    var rows = DB.getAllRows(DB.SHEETS.HOROSCOPES);
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][S.USER_ID - 1] === userId) {
        try {
          return JSON.parse(rows[i][S.CHART_JSON - 1]);
        } catch (e) {
          return null;
        }
      }
    }
    return null;
  }

  return {
    currentUserId: currentUserId,
    saveProfile:   saveProfile,
    getProfile:    getProfile,
    getHoroscope:  getHoroscope,
  };

})();

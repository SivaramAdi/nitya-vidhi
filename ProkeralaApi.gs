// ============================================================
// ProkeralaApi.gs — Prokerala REST API client.
// Handles OAuth2 token management and all API calls.
// Docs: https://api.prokerala.com/docs
// ============================================================

var ProkeralaApi = (function () {

  // ----------------------------------------------------------
  // Token management (stored in ApiTokens sheet)
  // ----------------------------------------------------------

  function getStoredToken() {
    var rows = DB.getAllRows(DB.SHEETS.API_TOKENS);
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][0] === 'prokerala') {
        return {
          token:     rows[i][1],
          expiresAt: new Date(rows[i][2]),
          rowIndex:  i + 2,
        };
      }
    }
    return null;
  }

  function fetchNewToken() {
    var response = UrlFetchApp.fetch(CONFIG.PROKERALA.TOKEN_URL, {
      method: 'post',
      contentType: 'application/x-www-form-urlencoded',
      payload: {
        grant_type:    'client_credentials',
        client_id:     CONFIG.PROKERALA.CLIENT_ID,
        client_secret: CONFIG.PROKERALA.CLIENT_SECRET,
      },
      muteHttpExceptions: true,
    });

    var code = response.getResponseCode();
    if (code !== 200) {
      throw new Error('Prokerala token fetch failed: HTTP ' + code + ' ' + response.getContentText());
    }

    var data = JSON.parse(response.getContentText());
    var expiresAt = new Date(Date.now() + (data.expires_in - 60) * 1000); // buffer 60s

    // Persist token
    var existing = getStoredToken();
    var row = ['prokerala', data.access_token, expiresAt.toISOString()];
    if (existing) {
      DB.updateRow(DB.SHEETS.API_TOKENS, existing.rowIndex, row);
    } else {
      DB.appendRow(DB.SHEETS.API_TOKENS, row);
    }

    return data.access_token;
  }

  function getToken() {
    var stored = getStoredToken();
    if (stored && stored.expiresAt > new Date()) {
      return stored.token;
    }
    return fetchNewToken();
  }

  // ----------------------------------------------------------
  // Base request helper
  // ----------------------------------------------------------

  function request(endpoint, params) {
    var token = getToken();
    var url = CONFIG.PROKERALA.BASE_URL + endpoint + '?' + buildQuery(params);

    var response = UrlFetchApp.fetch(url, {
      method: 'get',
      headers: { Authorization: 'Bearer ' + token },
      muteHttpExceptions: true,
    });

    var code = response.getResponseCode();
    if (code === 401) {
      // Token may have expired mid-session — force refresh once
      var freshToken = fetchNewToken();
      response = UrlFetchApp.fetch(url, {
        method: 'get',
        headers: { Authorization: 'Bearer ' + freshToken },
        muteHttpExceptions: true,
      });
      code = response.getResponseCode();
    }

    if (code !== 200) {
      throw new Error('Prokerala API error: HTTP ' + code + ' ' + response.getContentText());
    }

    return JSON.parse(response.getContentText());
  }

  function buildQuery(params) {
    return Object.keys(params)
      .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); })
      .join('&');
  }

  // ----------------------------------------------------------
  // Public API methods
  // ----------------------------------------------------------

  /**
   * Fetch panchang for a specific date + location.
   * @param {string} isoDatetime  e.g. "2026-03-19T06:00:00+05:30"
   * @param {number} lat
   * @param {number} lon
   * @returns {Object} raw Prokerala panchang response
   */
  function getPanchang(isoDatetime, lat, lon) {
    return request('/panchang', {
      datetime:    isoDatetime,
      coordinates: lat + ',' + lon,
      ayanamsa:    CONFIG.PROKERALA.AYANAMSA,
    });
  }

  /**
   * Fetch current planetary positions.
   * @param {string} isoDatetime
   * @param {number} lat
   * @param {number} lon
   * @returns {Object} raw Prokerala planet-position response
   */
  function getPlanetPositions(isoDatetime, lat, lon) {
    return request('/planet-position', {
      datetime:    isoDatetime,
      coordinates: lat + ',' + lon,
      ayanamsa:    CONFIG.PROKERALA.AYANAMSA,
    });
  }

  /**
   * Fetch birth chart (kundli) for a given birth datetime + location.
   * @param {string} isoDatetime  birth datetime
   * @param {number} lat          birth latitude
   * @param {number} lon          birth longitude
   * @returns {Object} raw Prokerala kundli response
   */
  function getKundli(isoDatetime, lat, lon) {
    return request('/kundli', {
      datetime:    isoDatetime,
      coordinates: lat + ',' + lon,
      ayanamsa:    CONFIG.PROKERALA.AYANAMSA,
    });
  }

  return {
    getPanchang:       getPanchang,
    getPlanetPositions: getPlanetPositions,
    getKundli:         getKundli,
  };

})();

// ============================================================
// ContentService.gs — Slokam + Ritual content matching.
//
// Reads from Slokams and Rituals sheets.
// Matches rows by trigger_* columns against the current
// panchang + user context. "*" in any trigger = always match.
// ============================================================

var ContentService = (function () {

  // ----------------------------------------------------------
  // Matching logic
  // ----------------------------------------------------------

  /**
   * Returns true if a trigger value matches the current context value.
   * A trigger of "*" matches anything.
   */
  function matches(trigger, value) {
    if (!trigger || trigger === '*') return true;
    if (!value) return false;
    return trigger.toString().toLowerCase() === value.toString().toLowerCase();
  }

  function rowMatchesPanchang(row, S, ctx) {
    return matches(row[S.TRIGGER_THITHI - 1],    ctx.thithiName)
        && matches(row[S.TRIGGER_VARA - 1],       ctx.varaName)
        && matches(row[S.TRIGGER_NAKSHATRA - 1],  ctx.nakshatraName);
  }

  function rowMatchesDasa(row, S, userCtx) {
    if (!userCtx) return matches(row[S.TRIGGER_DASA - 1], '*');
    return matches(row[S.TRIGGER_DASA - 1], userCtx.currentDasa);
  }

  // ----------------------------------------------------------
  // Slokam loading
  // ----------------------------------------------------------

  function getSlokams(panchangCtx, userCtx) {
    var rows = DB.getAllRows(DB.SHEETS.SLOKAMS);
    var S = DB.SCHEMA.SLOKAMS;
    var results = [];

    rows.forEach(function (row) {
      // Skip inactive
      if (row[S.ACTIVE - 1] === false || row[S.ACTIVE - 1] === 'FALSE') return;

      if (rowMatchesPanchang(row, S, panchangCtx) && rowMatchesDasa(row, S, userCtx)) {
        results.push({
          id:              row[S.ID - 1],
          devanagari:      row[S.DEVANAGARI - 1],
          telugu:          row[S.TELUGU - 1],
          transliteration: row[S.TRANSLITERATION - 1],
          meaning:         row[S.MEANING_EN - 1],
          source:          row[S.SOURCE - 1],
          audioUrl:        row[S.AUDIO_URL - 1] || null,
        });
      }
    });

    return results;
  }

  // ----------------------------------------------------------
  // Ritual loading
  // ----------------------------------------------------------

  function getRituals(panchangCtx, userCtx, level) {
    var rows = DB.getAllRows(DB.SHEETS.RITUALS);
    var S = DB.SCHEMA.RITUALS;
    var results = [];

    rows.forEach(function (row) {
      if (row[S.ACTIVE - 1] === false || row[S.ACTIVE - 1] === 'FALSE') return;
      if (level && row[S.LEVEL - 1] !== level) return;

      if (rowMatchesPanchang(row, S, panchangCtx) && rowMatchesDasa(row, S, userCtx)) {
        var steps = [];
        try { steps = JSON.parse(row[S.STEPS_JSON - 1]); } catch (e) {}

        results.push({
          id:             row[S.ID - 1],
          level:          row[S.LEVEL - 1],
          titleDevanagari:row[S.TITLE_DEVANAGARI - 1],
          titleTelugu:    row[S.TITLE_TELUGU - 1],
          titleEn:        row[S.TITLE_EN - 1],
          steps:          steps,
          durationMins:   row[S.DURATION_MINS - 1],
        });
      }
    });

    return results;
  }

  // ----------------------------------------------------------
  // Public interface
  // ----------------------------------------------------------

  /**
   * @param {Object} panchangCtx  { thithiName, varaName, nakshatraName, ... }
   * @param {Object} userCtx      { currentDasa, currentAntardasa, ... } or null
   * @returns {{ slokams: [], rituals: [] }}
   */
  function getDaily(panchangCtx, userCtx) {
    return {
      slokams: getSlokams(panchangCtx, userCtx),
      rituals: getRituals(panchangCtx, userCtx, 'basic'),
    };
  }

  return { getDaily: getDaily };

})();

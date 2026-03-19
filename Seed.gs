// ============================================================
// Seed.gs — Seed placeholder content into Slokams + Rituals sheets.
// Run seedContent() once from the Apps Script editor.
// ============================================================

function seedContent() {
  seedSlokams();
  seedRituals();
  Logger.log('Seed complete.');
}

function seedSlokams() {
  var sheet = DB.getSheet(DB.SHEETS.SLOKAMS);
  if (sheet.getLastRow() > 1) {
    Logger.log('Slokams already seeded. Skipping.');
    return;
  }

  // Format: [id, trigger_thithi, trigger_vara, trigger_nakshatra, trigger_dasa,
  //          trigger_transit, devanagari, telugu, transliteration, meaning_en, source, audio_url, active]
  var slokams = [
    // ---- Daily (any day) ----
    [
      'S001', '*', '*', '*', '*', '*',
      'ॐ गणेशाय नमः',
      'ఓం గణేశాయ నమః',
      'Om Ganeshaya Namah',
      'Salutations to Lord Ganesha, remover of obstacles.',
      'Ganapati Atharvashirsha',
      '', true,
    ],
    [
      'S002', '*', '*', '*', '*', '*',
      'कराग्रे वसते लक्ष्मीः करमध्ये सरस्वती । करमूले तु गोविन्दः प्रभाते करदर्शनम् ॥',
      'కరాగ్రే వసతే లక్ష్మీః కరమధ్యే సరస్వతీ । కరమూలే తు గోవిందః ప్రభాతే కరదర్శనమ్ ॥',
      'Karāgre vasate Lakṣmīḥ karamadhye Sarasvatī | Karamūle tu Govindaḥ prabhāte karadarśanam ||',
      'At the fingertips dwells Lakshmi, at the middle of the palm Saraswati, at the base Govinda. View your palms at dawn.',
      'Prabhata Shloka',
      '', true,
    ],
    // ---- Ekadasi specific ----
    [
      'S003', 'Ekadasi', '*', '*', '*', '*',
      'नमो भगवते वासुदेवाय',
      'నమో భగవతే వాసుదేవాయ',
      'Namo Bhagavate Vasudevaya',
      'Salutations to Lord Vasudeva (Vishnu). Especially auspicious on Ekadasi.',
      'Vishnu Purana',
      '', true,
    ],
    // ---- Saturday (Shani) ----
    [
      'S004', '*', 'Saturday', '*', '*', '*',
      'नीलाञ्जनसमाभासं रविपुत्रं यमाग्रजम् । छायामार्तण्डसम्भूतं तं नमामि शनैश्चरम् ॥',
      'నీలాంజనసమాభాసం రవిపుత్రం యమాగ్రజమ్ । ఛాయామార్తండసంభూతం తం నమామి శనైశ్చరమ్ ॥',
      'Nīlāñjanasamābhāsaṃ raviputraṃ yamāgrajam | Chāyāmārtaṇḍasambhūtaṃ taṃ namāmi śanaiścaram ||',
      'I salute Shani, dark as collyrium, son of the Sun, elder brother of Yama, born of Chaya and the Sun.',
      'Navagraha Stotram',
      '', true,
    ],
    // ---- Purnima (Full Moon) ----
    [
      'S005', 'Purnima', '*', '*', '*', '*',
      'पूर्णमदः पूर्णमिदं पूर्णात्पूर्णमुदच्यते । पूर्णस्य पूर्णमादाय पूर्णमेवावशिष्यते ॥',
      'పూర్ణమదః పూర్ణమిదం పూర్ణాత్పూర్ణముదచ్యతే । పూర్ణస్య పూర్ణమాదాయ పూర్ణమేవావశిష్యతే ॥',
      'Pūrṇamadaḥ pūrṇamidaṃ pūrṇātpūrṇamudacyate | Pūrṇasya pūrṇamādāya pūrṇamevāvaśiṣyate ||',
      'That is whole, this is whole. From the whole, the whole arises. Taking the whole from the whole, the whole remains.',
      'Isha Upanishad — Shanti Patha',
      '', true,
    ],
    // ---- Amavasya ----
    [
      'S006', 'Amavasya', '*', '*', '*', '*',
      'पितृभ्यः स्वधा नमः',
      'పితృభ్యః స్వధా నమః',
      'Pitṛbhyaḥ svadhā namaḥ',
      'Salutations and oblations to the ancestors. Offered on Amavasya for pitru tarpana.',
      'Traditional — Pitru Tarpana',
      '', true,
    ],
    // ---- Rohini Nakshatra ----
    [
      'S007', '*', '*', 'Rohini', '*', '*',
      'नमो भगवते श्रीकृष्णाय',
      'నమో భగవతే శ్రీకృష్ణాయ',
      'Namo Bhagavate Shri Krishnaya',
      'Salutations to Lord Krishna. Rohini is the birth nakshatra of Krishna.',
      'Traditional',
      '', true,
    ],
  ];

  slokams.forEach(function (row) { DB.appendRow(DB.SHEETS.SLOKAMS, row); });
  Logger.log('Seeded ' + slokams.length + ' slokams.');
}

function seedRituals() {
  var sheet = DB.getSheet(DB.SHEETS.RITUALS);
  if (sheet.getLastRow() > 1) {
    Logger.log('Rituals already seeded. Skipping.');
    return;
  }

  // Format: [id, level, trigger_thithi, trigger_vara, trigger_nakshatra, trigger_dasa,
  //          title_devanagari, title_telugu, title_en, steps_json, duration_mins, active]
  var rituals = [
    [
      'R001', 'basic', '*', '*', '*', '*',
      'नित्य प्रातः विधि',
      'నిత్య ప్రాతః విధి',
      'Daily Morning Ritual',
      JSON.stringify([
        {
          step: 1,
          devanagari:      'प्रातःस्मरण — उठते समय कर-दर्शन करें',
          telugu:          'ప్రాతఃస్మరణ — లేచిన వెంటనే అరచేతులు చూసుకోవాలి',
          transliteration: 'Prātaḥsmaraṇa — Upon waking, view your palms',
          meaning:         'Offer prayers immediately upon waking, viewing the palms as a symbol of Lakshmi, Saraswati, and Govinda.',
        },
        {
          step: 2,
          devanagari:      'भूमि-स्पर्श — पृथ्वी को नमस्कार करें',
          telugu:          'భూమి-స్పర్శ — భూమికి నమస్కారం చేయాలి',
          transliteration: 'Bhūmi-sparśa — Seek forgiveness from Bhudevi before touching the earth',
          meaning:         'Before placing feet on the ground, ask Bhudevi\'s forgiveness for treading on her.',
        },
        {
          step: 3,
          devanagari:      'शौच-स्नान — स्नान करें, पवित्र हों',
          telugu:          'శౌచ-స్నానం — స్నానం చేసి పవిత్రులు కావాలి',
          transliteration: 'Śauca-snāna — Bathe and purify the body',
          meaning:         'Physical purification is the foundation of all spiritual practice.',
        },
        {
          step: 4,
          devanagari:      'संध्यावन्दन — गायत्री जप',
          telugu:          'సంధ్యావందన — గాయత్రీ జపం',
          transliteration: 'Sandhyāvandana — Gayatri japa',
          meaning:         'Recite the Gayatri Mantra facing east at dawn.',
        },
        {
          step: 5,
          devanagari:      'दीप-पूजा — दीपक जलाएं, आरती करें',
          telugu:          'దీప-పూజ — దీపం వెలిగించి ఆరతి ఇవ్వాలి',
          transliteration: 'Dīpa-pūjā — Light the lamp and offer aarti',
          meaning:         'Light a ghee or oil lamp before the home deity. Offer incense and flowers.',
        },
      ]),
      20, true,
    ],
    [
      'R002', 'basic', 'Ekadasi', '*', '*', '*',
      'एकादशी व्रत विधि',
      'ఏకాదశీ వ్రత విధి',
      'Ekadasi Vrata Observance',
      JSON.stringify([
        {
          step: 1,
          devanagari:      'उपवास — अन्न-त्याग संकल्प',
          telugu:          'ఉపవాసం — అన్న-త్యాగ సంకల్పం',
          transliteration: 'Upavāsa — Take the vow of fasting from grains',
          meaning:         'On Ekadasi, abstain from rice, wheat, and all grains. Consume only fruits and milk if needed.',
        },
        {
          step: 2,
          devanagari:      'विष्णु-पूजा — तुलसी अर्पण',
          telugu:          'విష్ణు-పూజ — తులసీ అర్పణ',
          transliteration: 'Viṣṇu-pūjā — Offer Tulasi to Lord Vishnu',
          meaning:         'Offer Tulasi leaves to Vishnu on Ekadasi. Chant Vishnu Sahasranama if possible.',
        },
        {
          step: 3,
          devanagari:      'रात्रि-जागरण — भजन-कीर्तन',
          telugu:          'రాత్రి-జాగరణ — భజన-కీర్తన',
          transliteration: 'Rātri-jāgaraṇa — Night vigil with bhajan and kirtan',
          meaning:         'Staying awake through the night on Ekadasi in devotion is considered highly meritorious.',
        },
      ]),
      30, true,
    ],
  ];

  rituals.forEach(function (row) { DB.appendRow(DB.SHEETS.RITUALS, row); });
  Logger.log('Seeded ' + rituals.length + ' rituals.');
}

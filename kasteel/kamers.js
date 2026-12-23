// De kamers van het kasteel. x, y = plek op de tv (1600 x 900), r = hoe dicht de zaklamp moet komen,
// vak = [x, y, breedte] van het vierkant dat groot op de gsm komt,
// plek = [x, y, breedte, hoogte] van het beeld waarop het open staat (geen plek = geen open beeld),
// vond = waar de vondst ligt, doe = het gebaar op de gsm.
// De volgorde van de dingen is ook de volgorde waarin de open beelden over elkaar liggen.
// Per kamer: slot = kan op slot zitten, spoor = daar kan een voetafdruk zitten,
// schuil = daarachter zit op het einde de dader, gang = waar de lamp dan moet schijnen (voeten op y = voet).
// uit = hier vallen de zaklampen één keer uit, extra = een beeld dat vanzelf verschijnt.
// kleur = wat je wegwrijft om het spoor te zien.
export const KAMERS = {
  bib: {
    slot: 'kist', spoor: 'haard', schuil: 'kast', kleur: ['#8d8792', '#a59fa8', '#b3adb5'],
    gang: { x: 1300, y: 600, r: 130, voet: 800 },
    dingen: {
      gordijn: { x: 172, y: 330, r: 135, vak: [8, 170, 330], doe: 'opzij', plek: [8.3, 76.7, 330, 673.3], vond: [180, 330] },
      lade: { x: 470, y: 620, r: 115, vak: [290, 480, 370], doe: 'omlaag', plek: [280.8, 500, 409.2, 299.2], vond: [460, 620] },
      schilderij: { x: 827, y: 208, r: 125, vak: [625, 20, 385], doe: 'opzij', plek: [540.8, 20, 414.2, 370], vond: [825, 212] },
      kast: { x: 1237, y: 435, r: 150, vak: [1030, 230, 410], doe: 'opzij', plek: [950, 40, 500, 860], vond: [1290, 480] },
      kist: { x: 1500, y: 760, r: 100, vak: [1330, 590, 270], doe: 'draai', plek: [1360, 610, 240, 180.8], vond: [1470, 720] },
      haard: { x: 738, y: 745, r: 90, vak: [600, 610, 270], doe: 'wrijf', vond: [738, 700] },
    },
  },
  keuken: {
    slot: 'potkast', spoor: 'meel', schuil: 'voorraad', kleur: ['#d9d4cc', '#efebe4', '#f8f5ef'],
    gang: { x: 1218, y: 540, r: 130, voet: 735 },
    dingen: {
      potkast: { x: 165, y: 480, r: 140, vak: [0, 300, 390], doe: 'opzij', plek: [0, 209.2, 390, 620.8], vond: [175, 535] },
      ketel: { x: 480, y: 600, r: 125, vak: [335, 415, 330], doe: 'draai', plek: [360, 335, 294.2, 405], vond: [468, 565] },
      oven: { x: 935, y: 520, r: 125, vak: [785, 375, 300], doe: 'omlaag', plek: [820, 422.5, 231.7, 295], vond: [928, 520] },
      voorraad: { x: 1220, y: 520, r: 140, vak: [1040, 340, 350], doe: 'opzij', plek: [1060, 273.3, 260, 556.7], vond: [1218, 540] },
      meel: { x: 710, y: 772, r: 100, vak: [575, 620, 270], doe: 'wrijf', vond: [710, 720] },
    },
  },
  kelder: {
    slot: 'kist', spoor: 'modder', schuil: 'tralies', kleur: ['#5b3b26', '#7a5236', '#6b452c'], uit: true,
    gang: { x: 1230, y: 540, r: 130, voet: 735 },
    dingen: {
      ton: { x: 195, y: 600, r: 140, vak: [15, 425, 345], doe: 'draai', plek: [0, 400, 319.2, 389.2], vond: [190, 610] },
      kist: { x: 525, y: 730, r: 115, vak: [385, 550, 290], doe: 'draai', plek: [395.8, 558.3, 251.7, 291.7], vond: [535, 640] },
      steen: { x: 655, y: 362, r: 125, vak: [500, 210, 300], doe: 'opzij', plek: [495, 240, 250, 230], vond: [665, 365] },
      tralies: { x: 1230, y: 515, r: 140, vak: [1050, 335, 350], doe: 'opzij', plek: [1050, 269.2, 310, 570.8], vond: [1230, 540] },
      modder: { x: 868, y: 768, r: 110, vak: [728, 615, 280], doe: 'wrijf', vond: [868, 720] },
    },
  },
  harnas: {
    slot: 'wapenkist', spoor: 'stof', schuil: 'tapijt', kleur: ['#8f8a86', '#a8a39e', '#b9b4ae'],
    extra: { beeld: 'hoofd', plek: [1168.3, 172.5, 222.5, 255] },
    gang: { x: 245, y: 540, r: 130, voet: 735 },
    dingen: {
      tapijt: { x: 215, y: 430, r: 140, vak: [40, 250, 350], doe: 'opzij', plek: [40, 118.3, 400, 641.7], vond: [245, 520] },
      helm: { x: 480, y: 320, r: 115, vak: [350, 195, 260], doe: 'omlaag', plek: [385, 230, 208.3, 219.2], vond: [480, 320] },
      schild: { x: 760, y: 305, r: 125, vak: [585, 140, 310], doe: 'draai', plek: [540, 143.3, 322.5, 326.7], vond: [762, 303] },
      wapenkist: { x: 1030, y: 720, r: 120, vak: [880, 540, 300], doe: 'draai', plek: [900, 535, 250.8, 315], vond: [1018, 640] },
      stof: { x: 735, y: 775, r: 105, vak: [595, 620, 280], doe: 'wrijf', vond: [735, 720] },
    },
  },
  slaap: {
    slot: 'nachtkast', spoor: 'spiegel', schuil: 'kleerkast', kleur: ['#8fa3c8', '#aebfdc', '#c3d0e6'],
    gang: { x: 228, y: 540, r: 130, voet: 742 },
    dingen: {
      kleerkast: { x: 212, y: 440, r: 145, vak: [15, 245, 390], doe: 'opzij', plek: [0, 170, 470, 660], vond: [228, 500] },
      nachtkast: { x: 555, y: 615, r: 120, vak: [410, 480, 290], doe: 'omlaag', plek: [450, 500, 199.2, 284.2], vond: [552, 650] },
      doodskist: { x: 815, y: 485, r: 135, vak: [620, 290, 390], doe: 'opzij', plek: [670, 190, 495, 597.5], vond: [815, 500] },
      hoedendoos: { x: 1480, y: 610, r: 125, vak: [1300, 440, 300], doe: 'draai', plek: [1225, 435, 375, 395], vond: [1470, 560] },
      spiegel: { x: 1226, y: 455, r: 130, vak: [1076, 305, 300], doe: 'wrijf', vond: [1235, 455] },
    },
  },
  toren: {
    slot: 'koffer', spoor: 'sneeuw', schuil: 'klok', kleur: ['#dbe6f7', '#f0f5fd', '#ffffff'],
    gang: { x: 185, y: 530, r: 130, voet: 728 },
    dingen: {
      klok: { x: 185, y: 480, r: 145, vak: [0, 295, 370], doe: 'opzij', plek: [0, 220, 340, 610], vond: [185, 500] },
      sterrenkaart: { x: 492, y: 300, r: 130, vak: [320, 125, 345], doe: 'omlaag', plek: [330.8, 113.3, 323.3, 356.7], vond: [500, 320] },
      koffer: { x: 465, y: 735, r: 115, vak: [320, 560, 290], doe: 'draai', plek: [330, 536.7, 268.3, 323.3], vond: [483, 660] },
      telescoop: { x: 890, y: 470, r: 135, vak: [710, 290, 360], doe: 'draai', plek: [620.8, 284.2, 457.5, 415.8], vond: [893, 470] },
      sneeuw: { x: 1245, y: 765, r: 110, vak: [1105, 615, 280], doe: 'wrijf', vond: [1245, 715] },
    },
  },
};

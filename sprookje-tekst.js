// De zinnen van het sprookje. Tante Neni kan ze inspreken:
// één geluidsbestand per zin, met de naam  sp-<code>.mp3  (of .m4a),
// naast index.html gezet. Ontbreekt een opname, dan leest de browser voor.
// Er zijn twee verhalen: de verdwenen maan (verhaal 1) en het gevallen sterretje (verhaal 2).
// Het spel wisselt af: de ene keer verhaal 1, de volgende keer verhaal 2.
export const LINES = {
  // ---------- VERHAAL 1: de verdwenen maan
  intro1: 'Er was eens een klein dorpje. Het was nacht, en iedereen lag lekker te slapen.',
  intro2: 'Maar wacht eens even... Waar is de maan? De maan was weg!',
  intro3: 'Zonder maan was het heel donker. Dat vonden de nachtdiertjes helemaal niet leuk.',
  elf1: 'Plots kwam er een klein lichtje aangevlogen. Het was Lichtje, het elfje.',
  elf2: 'Hallo kinderen! Willen jullie mij helpen om de maan terug te vinden?',
  elf3: 'Kies maar: gaan we door het bos, of over de brug?',

  bos1: 'Jullie gaan het bos in. Wat hoor je daar? Een zacht gehuil...',
  bos2: 'Het is Wolly, de weerwolf. Hij is helemaal niet eng. Hij is lief, en een beetje verdrietig.',
  bos3: 'Wolly wil zo graag naar de maan huilen, maar zonder maan lukt het niet. Help je hem? Tik snel op je knop!',
  bos4: 'Auuuuuu! Goed zo! Wolly is weer blij. Hij gaat mee zoeken.',

  brug1: 'Jullie lopen over de oude houten brug. En kijk, onder de brug hangen... vleermuisjes!',
  brug2: 'Ze slapen ondersteboven. Misschien weten zij waar de maan is. Maak ze wakker! Tik snel op je knop!',
  brug3: 'Piep piep! De vleermuisjes zijn wakker. Ze fladderen vrolijk mee.',

  mid1: 'Verderop zien jullie een groot kasteel, en een oude boom met een uil erin.',
  mid2: 'Wie vragen we om hulp? Kies maar!',

  kas1: 'Klop, klop! De deur van het kasteel gaat open. Daar staat Graaf Tandje, de vampier.',
  kas2: 'Hij heeft twee kleine tandjes, een lange zwarte mantel, en een hele vriendelijke lach.',
  kas3: 'De maan? Die heb ik zien slapen, bovenop de hoogste wolk! Kom maar, ik wijs jullie de weg.',

  uil1: 'In de oude boom zit Oehoe, de wijze uil.',
  uil2: 'Oehoe, oehoe! Ik zie alles, ook in het donker. De maan ligt te slapen op de hoogste wolk!',

  wolk1: 'Samen klimmen jullie hoger en hoger, tot op de allerhoogste wolk.',
  wolk2: 'En ja hoor! Daar ligt de maan. Ze snurkt zachtjes, met een slaapmutsje op.',
  wolk3: 'Hoe maken we de maan wakker? Zingen we een liedje, of kietelen we haar met een veer?',
  lied1: 'Iedereen zingt zo luid als hij kan! Tik op je knop om mee te zingen!',
  kiet1: 'Kietel, kietel, kietel! Tik op je knop om de maan te kietelen!',

  end1: 'De maan opent één oog. Dan het andere oog. En dan... lacht ze!',
  end2: 'Dank je wel, kinderen! Ik was zo moe, ik was gewoon in slaap gevallen.',
  end3: 'De maan schijnt weer helder. Alle nachtdiertjes dansen en feesten.',
  end4: 'En de kinderen? Die gaan moe maar blij naar huis, naar hun warme bedje.',
  end5: 'En ze leefden nog lang en gelukkig. Einde!',

  // ---------- VERHAAL 2: het gevallen sterretje (kerstavond)
  sterintro1: 'Het was kerstavond. In het dorpje lag overal sneeuw, en de grote kerstboom op het plein stond te schitteren.',
  sterintro2: 'Maar kijk eens naar boven... Daar valt iets! Het is een klein sterretje, het tuimelt zo uit de hemel!',
  sterintro3: 'Plof! Het sterretje is ergens in de sneeuw geland. Waar zou het nu liggen?',
  sterelf1: 'Daar is Lichtje, het elfje, weer! Hallo kinderen! Gaan we samen het sterretje zoeken?',
  sterelf2: 'Kijken we in de diepe sneeuw, of bij de bevroren vijver?',

  sneeuw1: 'Jullie stappen door de diepe sneeuw. Knars, knars, knars.',
  sneeuw2: 'Kijk, daar is Wolly, de weerwolf! Hij snuffelt aan een grote sneeuwhoop. Daar binnen glinstert iets!',
  sneeuw3: 'Help Wolly graven! Tik snel op je knop!',
  sneeuw4: 'Hoera! Daar is het sterretje! Het zat helemaal verstopt in de sneeuw.',

  vijver1: 'Jullie glijden naar de bevroren vijver. De vleermuisjes schaatsen er vrolijk rondjes.',
  vijver2: 'Maar kijk, in een blok ijs zit iets dat glinstert. Het sterretje zit vast! Blaas er warme lucht op! Tik snel op je knop!',
  vijver3: 'Krak! Het ijs smelt, en het sterretje is vrij!',

  ster1: 'Dag kinderen, ik ben Sterretje. Ik ben uit de hemel gevallen, en nu ben ik zo moe. Ik kan niet meer vliegen.',
  ster2: 'Wie brengt Sterretje terug naar de hemel? Graaf Tandje met zijn vliegende mantel, of Oehoe de uil?',

  tandje1: 'Graaf Tandje zwiert zijn lange zwarte mantel open. Iedereen goed vasthouden! Daar gaan we!',
  tandje2: 'Jullie vliegen hoog over het dorp. Wat ziet alles er klein uit van hierboven!',
  oehoe1: 'Oehoe spreidt haar grote vleugels. Iedereen mag op haar zachte rug. Oehoe, oehoe, daar gaan we!',
  oehoe2: 'Jullie vliegen hoog over het bos. De bomen lijken wel kleine kerstboompjes.',

  hemel1: 'Daar is de hemel, vol lachende sterren. Maar Sterretje is nog zo moe. Het schijnt bijna niet meer.',
  hemel2: 'Hoe maken we Sterretje weer sterk? Zingen we een kerstliedje, of geven we een dikke knuffel?',
  klied1: 'Iedereen zingt een kerstliedje! Tik op je knop om mee te zingen!',
  knuffel1: 'Een dikke knuffel voor Sterretje! Tik op je knop om te knuffelen!',

  sterend1: 'Sterretje begint te glimmen. Eerst een beetje, dan meer, en dan... straalt het helemaal!',
  sterend2: 'Dank je wel, lieve kinderen! Nu kan ik weer schijnen.',
  sterend3: 'Sterretje gaat terug naar zijn plekje, precies boven de kerstboom van het dorp.',
  sterend4: 'En de kinderen? Die gaan naar huis, waar een warme chocomelk op hen wacht.',
  sterend5: 'Vrolijk kerstfeest! En ze leefden nog lang en gelukkig. Einde!',
};

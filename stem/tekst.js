// De gesproken zinnen buiten het kasteel, twee per spel:
//   <spel>_tv  : op de tv, vlak voor het spel begint
//   <spel>_gsm : op de gsm, bij een tik op de luidspreker
// Eén geluidsbestand per zin: stem/<code>.mp3. Een zin vervangen? Zet een nieuw bestand op dezelfde plek.
// tools/stem.py knipt ze uit één lange opname. Verandert de besturing van een spel, pas dan ook de zin aan.
export const ZINNEN = {
  pinata_tv: 'Het spel van Oma en Opa!',
  pinata_gsm: 'Is het jouw beurt? Veeg dan heel hard over het scherm en sla tegen de piñata!',
  fiets_tv: 'Het spel van Mama en Papa!',
  fiets_gsm: 'Kantel je gsm naar links en rechts om te sturen. Schud om je cadeau te gebruiken!',
  ski_tv: 'Het spel van Moeke en Vake!',
  ski_gsm: 'Duw op de knop en laat los om te springen. Hou je langer vast, dan spring je hoger!',
  eend_tv: 'Het spel van Nonkel Witse!',
  eend_gsm: 'Trek het zakje graan naar beneden en laat los. Schiet het graan naar de eendjes!',
  sprookje_tv: 'Het spel van Tante Neni!',
  sprookje_gsm: 'Je gsm is een zaklamp. Schijn in het kasteel, doe alles open wat je vindt, en ontdek wie de dief is!',
  zee_tv: 'Het spel van Bompa!',
  zee_gsm: 'Sleep je haakje naar beneden. Heb je beet? Draai dan rondjes om het visje te vangen!',
};

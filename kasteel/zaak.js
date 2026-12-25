// Wie heeft het gedaan, en welke aanwijzingen leiden erheen? Elke keer anders.
import { KAMERS } from './kamers.js';
import { VERDACHT, TEKENS, isGroot, kanVliegen } from './delen.js';

export const kies = (a) => a[Math.floor(Math.random() * a.length)];
export const schud = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// Wie mag weg door deze aanwijzing?
export const onschuldig = (a) => (a.soort === 'foto' ? a.wie : a.soort === 'afdruk' ? VERDACHT.filter((v) => isGroot(v) !== a.groot) : VERDACHT.filter((v) => !kanVliegen(v)));

// Twee aanwijzingen, in willekeurige volgorde: een afdruk (groot of klein) en een foto met wie er dan nog overblijft.
// Samen laten ze enkel de dader over. De krassen ('hoog') vielen weg: wie er kan vliegen was te moeilijk voor de jongsten.
export function maakAanwijzingen(dader) {
  const groot = isGroot(dader);
  return schud([{ soort: 'afdruk', groot }, { soort: 'foto', wie: schud(VERDACHT.filter((v) => v !== dader && isGroot(v) === groot)) }]);
}
export const nieuweZaak = (dader = kies(VERDACHT)) => ({ dader, aanwijzingen: maakAanwijzingen(dader) });

const PLEKKEN = 4; // zoveel plekken per kamer kunnen open, de andere doen deze keer niet mee

// Wat ligt waar in deze kamer? Een afdruk ligt altijd op de plek waar je wrijft, een foto of het teken ergens anders.
export function vulKamer(k, aanwijzing) {
  const K = KAMERS[k], ligt = {};
  const vrij = schud(Object.keys(K.dingen).filter((d) => d !== K.spoor && (aanwijzing || d !== K.schuil)));
  const doel = aanwijzing && aanwijzing.soort === 'afdruk' ? K.spoor : vrij[0];
  const tekens = schud(Object.keys(TEKENS)).slice(0, 3), t = tekens[0];
  ligt[doel] = aanwijzing || { soort: 'teken', t };
  // In de laatste kamer telt de geheime deur ook als plek. Die gaat pas mee als het teken gevonden is.
  const rest = vrij.filter((d) => d !== doel).slice(0, PLEKKEN - (aanwijzing ? 1 : 2));
  const niets = schud(['spin', 'ogen', 'muis']);
  rest.forEach((d, i) => { ligt[d] = { soort: niets[i % niets.length] }; });
  return { k, doel, ligt, teken: aanwijzing ? null : t, tekens: schud(tekens), klopt: aanwijzing || null };
}

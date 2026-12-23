// Wie heeft het gedaan, en welke aanwijzingen leiden erheen? Elke keer anders.
import { KAMERS } from './kamers.js';
import { VERDACHT, TEKENS, isGroot, kanVliegen } from './delen.js';

export const kies = (a) => a[Math.floor(Math.random() * a.length)];
export const schud = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// Wie mag weg door deze aanwijzing?
export const onschuldig = (a) => (a.soort === 'foto' ? a.wie : a.soort === 'afdruk' ? VERDACHT.filter((v) => isGroot(v) !== a.groot) : VERDACHT.filter((v) => !kanVliegen(v)));

// Drie aanwijzingen. Elke aanwijzing schakelt minstens één verdachte uit, en na de derde blijft enkel de dader over.
export function maakAanwijzingen(dader) {
  const anderen = VERDACHT.filter((v) => v !== dader);
  for (;;) {
    const foto = () => ({ soort: 'foto', wie: schud(anderen).slice(0, 1 + Math.floor(Math.random() * 2)) });
    const extra = kanVliegen(dader) && Math.random() < 0.6 ? { soort: 'hoog' } : foto();
    const lijst = schud([{ soort: 'afdruk', groot: isGroot(dader) }, foto(), extra]);
    const over = new Set(anderen);
    const zinvol = lijst.every((a) => { const voor = over.size; onschuldig(a).forEach((v) => over.delete(v)); return over.size < voor; });
    if (zinvol && !over.size) return lijst;
  }
}
export const nieuweZaak = (dader = kies(VERDACHT)) => ({ dader, aanwijzingen: maakAanwijzingen(dader) });

// Wat ligt waar in deze kamer? Het doel (de aanwijzing, of op het einde het teken) heeft altijd
// eerst iets anders nodig: een sleutel voor het slot, of een loep voor het spoor.
export function vulKamer(k, aanwijzing) {
  const K = KAMERS[k], ligt = {};
  const doel = aanwijzing && aanwijzing.soort === 'afdruk' ? K.spoor : K.slot;
  const nodig = doel === K.spoor ? 'loep' : 'sleutel';
  const t = kies(Object.keys(TEKENS));
  ligt[doel] = aanwijzing || { soort: 'teken', t };
  // In de laatste kamer blijft de schuilplek dicht tot iemand het teken kent.
  const rest = schud(Object.keys(K.dingen).filter((d) => d !== doel && (aanwijzing || d !== K.schuil)));
  ligt[rest[0]] = { soort: nodig };
  const niets = schud(['spin', 'ogen', 'muis']);
  rest.slice(1).forEach((d, i) => { ligt[d] = { soort: niets[i % niets.length] }; });
  return { k, doel, nodig, ligt, teken: aanwijzing ? null : t, klopt: aanwijzing || null };
}

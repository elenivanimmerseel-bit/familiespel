// De 3D-beelden in de spellen: achtergronden (fig/veld-*.webp) en losse dingen (fig/los-*.webp).
// Gemaakt met tools/velden.py. Elk los beeld heeft een vak [x0, x1, y0, y1] in pixels rond zijn nulpunt.
const VAK = {
  'eend-white': [-72, 78, -80, 22], 'eend-brown': [-72, 78, -80, 22], 'eend-green': [-72, 78, -80, 22], 'eend-chick': [-32, 36, -42, 16], emmer: [-42, 42, -88, 6],
  'ezel-lijf': [-170, 170, -25, 160], 'ezel-kop': [40, 320, -225, 95], 'ezel-poot': [-42, 42, 70, 230], 'ezel-staart': [-230, -120, 20, 150], cactus: [-105, 105, -270, 25],
  sneeuwpop: [-60, 60, -90, 10], sneeuwhoed: [-30, 30, -108, -74], mok: [-28, 44, -64, 6], gondel: [-40, 40, -4, 72], den: [-75, 75, -175, 12], berghut: [-195, 195, -390, 20], kip: [-42, 42, -56, 16],
  'vis-orange': [-76, 58, -62, 44], 'vis-blue': [-76, 58, -62, 44], 'vis-pink': [-76, 58, -62, 44], 'vis-green': [-76, 58, -62, 44], 'vis-puffer': [-56, 48, -46, 46], 'vis-star': [-52, 52, -54, 48], 'vis-boot': [-42, 52, -48, 32],
  krab: [-38, 38, -44, 30], bootje: [-160, 160, -55, 75], walvis: [-200, 245, -75, 115],
  // de uitleg op de gsm
  'uit-hand': [-36, 56, -8, 98], 'uit-gsm': [-50, 50, -80, 80], 'uit-stok': [-10, 10, -114, 14], 'uit-fiets': [-52, 54, -66, 18], 'uit-wiel': [-29, 29, -29, 29], 'uit-duim': [-20, 20, -20, 20],
  'uit-boom': [-55, 55, -115, 5], 'uit-huis1': [-55, 55, -115, 5], 'uit-huis2': [-55, 55, -115, 5],
  // het sprookje
  'wolly-sad': [-105, 155, -275, 30], 'wolly-happy': [-105, 155, -275, 30], 'wolly-howl': [-105, 155, -275, 30], 'vleer-wakker': [-48, 48, -28, 20], 'vleer-slaap': [-48, 48, -28, 20], tandje: [-100, 100, -280, 25],
  uil: [-85, 85, -155, 25], 'uil-praat': [-85, 85, -155, 25], 'maan-slaap': [-130, 145, -165, 110], 'maan-wakker': [-110, 110, -110, 110],
  elf: [-28, 54, -48, 40], elfvleugel: [-48, 4, -38, 24], wolk: [-210, 210, -105, 75], 'vleugel-tandje': [-310, 10, -235, -45], 'vleugel-uil': [-310, 20, -250, 10],
};
const map = new URL('fig/', import.meta.url).href;

// Los beeld als <image> in een SVG. s = grootte, extra = bijkomende attributen.
export function los(naam, s = 1, extra = '') {
  const [x0, x1, y0, y1] = VAK[naam];
  return `<image href="${map}los-${naam}.webp" x="${x0 * s}" y="${y0 * s}" width="${(x1 - x0) * s}" height="${(y1 - y0) * s}" ${extra}/>`;
}
// Achtergrond over het hele speelveld van 1600 x 900.
export const veld = (naam) => `<image href="${map}veld-${naam}.webp" width="1600" height="900" preserveAspectRatio="none"/>`;
// Alvast ophalen, zodat niets later binnenvalt. Een spel roept dit op zodra zijn bestand geladen is.
const bewaard = [];
export function haalOp(velden, dingen = [], keuzes = []) {
  for (const n of [...velden.map((v) => `veld-${v}`), ...dingen.map((d) => `los-${d}`), ...keuzes.map((k) => `kies-${k}`)]) { const i = new Image(); i.src = `${map}${n}.webp`; bewaard.push(i); }
}
// Vierkante achtergrond (300 x 300) voor de uitleg op de gsm.
export const uitlegVeld = (spel) => `<image href="${map}uitleg-${spel}.webp" width="300" height="300"/>`;
export function haalUitleg(spellen) { for (const s of spellen) { const i = new Image(); i.src = `${map}uitleg-${s}.webp`; bewaard.push(i); } }
